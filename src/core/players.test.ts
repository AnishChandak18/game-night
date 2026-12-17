import { nextPlayerColour, normaliseName, validateName, type Player } from "./players.ts";

describe("normaliseName", () => {
  it("trims and collapses inner spaces", () => {
    expect(normaliseName("  Riya   Sharma ")).toBe("Riya Sharma");
  });
});

describe("validateName", () => {
  it("accepts a fresh name", () => {
    expect(validateName(" Riya ", ["Anish"], 20)).toEqual({ ok: true, name: "Riya" });
  });

  it("rejects empty and blank names", () => {
    expect(validateName("   ", [], 20)).toEqual({ ok: false, error: "empty" });
  });

  it("rejects names over the limit, counting characters not bytes", () => {
    expect(validateName("a".repeat(21), [], 20)).toEqual({ ok: false, error: "tooLong" });
    expect(validateName("é".repeat(20), [], 20).ok).toBe(true);
  });

  it("rejects duplicates regardless of case", () => {
    expect(validateName("riya", ["Riya"], 20)).toEqual({ ok: false, error: "duplicate" });
  });
});

describe("nextPlayerColour", () => {
  const player = (colour: Player["colour"]): Player => ({ id: colour, name: colour, colour });

  it("starts with yellow and rotates through the palette", () => {
    expect(nextPlayerColour([])).toBe("yellow");
    expect(nextPlayerColour([player("yellow")])).toBe("teal");
    expect(nextPlayerColour([player("yellow"), player("teal")])).toBe("violet");
    expect(nextPlayerColour([player("yellow"), player("teal"), player("violet")])).toBe("pink");
    expect(nextPlayerColour([player("yellow"), player("teal"), player("violet"), player("pink")])).toBe("yellow");
  });

  it("fills gaps left by removed players", () => {
    expect(nextPlayerColour([player("yellow"), player("violet"), player("pink")])).toBe("teal");
  });
});
