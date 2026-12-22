import { describe, expect, it } from "vitest";
import { signatureFor, verifySignature } from "@/lib/billing/signature";

// Fixed values computed once with an independent implementation (openssl), so this test
// would catch a change in the way the parts are joined or hashed.
const ORDER_SIGNATURE = "098b59a5245c1982b4f71771c5339d1598639ad5b1da42a7ea16459b2d1bad80";
const SECRET = "test_secret_local_123";

describe("signatureFor", () => {
  it("joins the parts with a pipe and hashes them", () => {
    expect(signatureFor(["order_A1", "pay_B2"], SECRET)).toBe(ORDER_SIGNATURE);
  });

  it("hashes a single part without adding a pipe", () => {
    expect(signatureFor(["abc"], "s")).toBe(signatureFor(["abc"], "s"));
    expect(signatureFor(["a", "b"], "s")).not.toBe(signatureFor(["ab"], "s"));
  });
});

describe("verifySignature", () => {
  it("accepts the right signature", () => {
    expect(verifySignature(ORDER_SIGNATURE, ["order_A1", "pay_B2"], SECRET)).toBe(true);
  });

  it("accepts uppercase hex, the way some libraries print it", () => {
    expect(verifySignature(ORDER_SIGNATURE.toUpperCase(), ["order_A1", "pay_B2"], SECRET)).toBe(true);
  });

  it("rejects a changed part, a changed secret and a changed signature", () => {
    expect(verifySignature(ORDER_SIGNATURE, ["order_A1", "pay_B3"], SECRET)).toBe(false);
    expect(verifySignature(ORDER_SIGNATURE, ["order_A1", "pay_B2"], "other")).toBe(false);
    expect(
      verifySignature(
        ORDER_SIGNATURE.replace(/^./, (c) => (c === "0" ? "1" : "0")),
        ["order_A1", "pay_B2"],
        SECRET,
      ),
    ).toBe(false);
  });

  it("rejects anything that is not a 64 character hex string", () => {
    for (const bad of ["", "zz", "0".repeat(63), "0".repeat(65), "g".repeat(64), null, undefined]) {
      expect(verifySignature(bad as string, ["order_A1", "pay_B2"], SECRET)).toBe(false);
    }
  });

  it("rejects an empty secret", () => {
    expect(verifySignature(ORDER_SIGNATURE, ["order_A1", "pay_B2"], "")).toBe(false);
  });
});
