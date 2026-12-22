import { createHmac, timingSafeEqual } from "node:crypto";

/** HMAC-SHA256 of the parts joined with "|", as lowercase hex. */
export function signatureFor(parts: string[], secret: string): string {
  return createHmac("sha256", secret).update(parts.join("|")).digest("hex");
}

/**
 * Checks a signature from Checkout or a webhook in constant time. A length that does not
 * match fails first, because `timingSafeEqual` throws on different lengths.
 */
export function verifySignature(
  received: string | null | undefined,
  parts: string[],
  secret: string,
): boolean {
  if (!secret || !received || !/^[0-9a-f]{64}$/i.test(received)) return false;
  const expected = Buffer.from(signatureFor(parts, secret), "hex");
  const actual = Buffer.from(received.toLowerCase(), "hex");
  return expected.length === actual.length && timingSafeEqual(expected, actual);
}
