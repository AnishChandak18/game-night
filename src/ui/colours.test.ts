import tokensCss from "./tokens.css?raw";
import { colours, playerColours, textColourOn, type SurfaceColour } from "./colours.ts";
import { contrastRatio, WCAG_AA_LARGE, WCAG_AA_NORMAL } from "./contrast.ts";

const surfaces: SurfaceColour[] = ["paper", "ink", "red", "yellow", "teal", "violet", "pink", "white"];

describe("colour tokens", () => {
  it.each([
    ["--paper", colours.paper],
    ["--ink", colours.ink],
    ["--red", colours.red],
    ["--red-text", colours.redText],
    ["--yellow", colours.yellow],
    ["--teal", colours.teal],
    ["--violet", colours.violet],
    ["--pink", colours.pink],
    ["--muted-on-paper", colours.mutedOnPaper],
    ["--muted-on-ink", colours.mutedOnInk],
  ])("tokens.css %s matches colours.ts", (cssVar, hex) => {
    const match = new RegExp(`${cssVar}:\\s*(#[0-9a-f]{6})`, "i").exec(tokensCss);
    expect(match?.[1]?.toLowerCase()).toBe(hex.toLowerCase());
  });
});

describe("text contrast", () => {
  it.each(surfaces.filter((surface) => surface !== "red"))(
    "text on %s meets 4.5:1",
    (surface) => {
      const ratio = contrastRatio(colours[textColourOn(surface)], colours[surface]);
      expect(ratio).toBeGreaterThanOrEqual(WCAG_AA_NORMAL);
    },
  );

  it("red only reaches the large-text level, so it carries large bold text only", () => {
    const ratio = contrastRatio(colours[textColourOn("red")], colours.red);
    expect(ratio).toBeGreaterThanOrEqual(WCAG_AA_LARGE);
    expect(ratio).toBeLessThan(WCAG_AA_NORMAL);
  });

  it("uses ink, never white, on violet", () => {
    expect(textColourOn("violet")).toBe("ink");
  });

  it.each([
    ["muted text on paper", colours.mutedOnPaper, colours.paper],
    ["muted text on ink", colours.mutedOnInk, colours.ink],
    ["yellow timer digits on ink", colours.yellow, colours.ink],
    ["white overflow count on ink", colours.white, colours.ink],
    ["red-text eyebrows and links on paper", colours.redText, colours.paper],
    ["red-text errors on white", colours.redText, colours.white],
  ])("%s meets 4.5:1", (_description, foreground, background) => {
    expect(contrastRatio(foreground, background)).toBeGreaterThanOrEqual(WCAG_AA_NORMAL);
  });

  it.each(playerColours)("ink initials on player colour %s meet 4.5:1", (colour) => {
    expect(contrastRatio(colours.ink, colours[colour])).toBeGreaterThanOrEqual(WCAG_AA_NORMAL);
  });
});
