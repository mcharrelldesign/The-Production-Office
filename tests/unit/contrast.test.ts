import { describe, expect, it } from "vitest";
import { composite, CONTRAST_CONTRACT, contrastRatio, evaluate, parseColor } from "@/lib/a11y/contrast";
import { tokenResolver } from "../helpers/tokens";

describe("colour parsing", () => {
  it("reads hex, rgb() and space-separated rgb with alpha", () => {
    expect(parseColor("#0E0E0F")).toEqual({ r: 14, g: 14, b: 15, a: 1 });
    expect(parseColor("#fff")).toEqual({ r: 255, g: 255, b: 255, a: 1 });
    expect(parseColor("rgba(255, 255, 255, 0.7)")).toEqual({ r: 255, g: 255, b: 255, a: 0.7 });
    expect(parseColor("rgb(255 255 255 / 0.5)")).toEqual({ r: 255, g: 255, b: 255, a: 0.5 });
    expect(parseColor("rgb(255 255 255 / 4%)").a).toBeCloseTo(0.04);
  });

  it("rejects colours it cannot measure rather than guessing", () => {
    expect(() => parseColor("oklch(0.7 0.1 20)")).toThrow();
  });

  it("matches known WCAG reference ratios", () => {
    expect(contrastRatio(parseColor("#000"), parseColor("#fff"))).toBeCloseTo(21, 5);
    expect(contrastRatio(parseColor("#777"), parseColor("#fff"))).toBeCloseTo(4.48, 2);
  });
});

describe("design token contrast contract", () => {
  const resolve = tokenResolver();

  it.each(CONTRAST_CONTRACT.map((c) => [`${c.fg} on ${c.bg}${c.under ? `/${c.under}` : ""} ≥ ${c.min}:1`, c] as const))(
    "%s",
    (_name, check) => {
      const { ratio } = evaluate(check, resolve);
      expect(ratio).toBeGreaterThanOrEqual(check.min);
    },
  );
});

describe("why the adjusted tokens exist", () => {
  // These document the brand values that fail, so a future "restore the original" edit is a conscious choice.
  const ground = parseColor("#0E0E0F");
  const surface = parseColor("#161617");
  const hoverOnSurface = composite(parseColor("rgb(255 255 255 / 0.04)"), surface);

  it("brand 45% labels drop below AA on a hover row", () => {
    const label = composite(parseColor("rgb(255 255 255 / 0.45)"), hoverOnSurface);
    expect(contrastRatio(label, hoverOnSurface)).toBeLessThan(4.5);
  });

  it("brand magenta is too dark for small text on ground", () => {
    expect(contrastRatio(parseColor("#CC1773"), ground)).toBeLessThan(4.5);
  });

  it("the brand hairline is too faint to mark a control's edge", () => {
    expect(contrastRatio(parseColor("#2A2A2C"), ground)).toBeLessThan(3);
  });
});
