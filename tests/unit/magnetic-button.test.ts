import { describe, expect, it } from "vitest";
import { magnetPull } from "@/components/marketing/magnetic-button";

// A 160x52 button whose top-left corner sits at (200, 300), so its centre
// is at (280, 326).
const RECT = { left: 200, top: 300, width: 160, height: 52 };
const FIELD = 48;
const SHELL = { pull: 0.14, max: 8 };

describe("magnetPull", () => {
  it("rests when the pointer is far from the button", () => {
    expect(magnetPull({ x: 20, y: 20 }, RECT, SHELL.pull, SHELL.max, FIELD)).toEqual({ x: 0, y: 0 });
  });

  it("rests at the exact centre, where there is nothing to lean toward", () => {
    expect(magnetPull({ x: 280, y: 326 }, RECT, SHELL.pull, SHELL.max, FIELD)).toEqual({ x: 0, y: 0 });
  });

  it("leans toward a pointer to the right of the centre", () => {
    // 40px right of centre: 40 * 0.14 = 5.6px, under the 8px cap.
    const pull = magnetPull({ x: 320, y: 326 }, RECT, SHELL.pull, SHELL.max, FIELD);
    expect(pull.x).toBeCloseTo((320 - 280) * SHELL.pull);
    expect(pull.y).toBeCloseTo(0);
  });

  it("starts pulling just outside the button, inside the field", () => {
    // 20px above the top edge: outside the box but within the 48px field.
    const pull = magnetPull({ x: 280, y: 280 }, RECT, SHELL.pull, SHELL.max, FIELD);
    expect(pull.x).toBeCloseTo(0);
    expect(pull.y).toBeLessThan(0);
  });

  it("stops pulling beyond the field", () => {
    // 60px left of the button: further than the 48px field allows.
    expect(magnetPull({ x: 140, y: 326 }, RECT, SHELL.pull, SHELL.max, FIELD)).toEqual({ x: 0, y: 0 });
  });

  it("caps the lean at max, keeping the direction", () => {
    // Far right inside the field: the raw pull would be 16.8px, over the cap.
    const pull = magnetPull({ x: 398, y: 326 }, RECT, SHELL.pull, SHELL.max, FIELD);
    expect(pull.x).toBeCloseTo(SHELL.max);
    expect(Math.hypot(pull.x, pull.y)).toBeCloseTo(SHELL.max);
  });

  it("caps diagonally too, without shooting past the circle", () => {
    const pull = magnetPull({ x: 398, y: 351 }, RECT, SHELL.pull, SHELL.max, FIELD);
    expect(Math.hypot(pull.x, pull.y)).toBeCloseTo(SHELL.max);
    expect(pull.x).toBeGreaterThan(0);
    expect(pull.y).toBeGreaterThan(0);
  });
});
