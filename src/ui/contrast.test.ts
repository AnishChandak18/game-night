import { contrastRatio, relativeLuminance } from "./contrast.ts";

describe("contrastRatio", () => {
  it("matches the WCAG reference values", () => {
    expect(contrastRatio("#000000", "#FFFFFF")).toBeCloseTo(21, 5);
    expect(contrastRatio("#FFFFFF", "#FFFFFF")).toBeCloseTo(1, 5);
    expect(contrastRatio("#777777", "#FFFFFF")).toBeCloseTo(4.48, 2);
  });

  it("is symmetric", () => {
    expect(contrastRatio("#E8364F", "#FFFFFF")).toBe(contrastRatio("#FFFFFF", "#E8364F"));
  });

  it("rejects malformed colours", () => {
    expect(() => relativeLuminance("red")).toThrow();
  });
});
