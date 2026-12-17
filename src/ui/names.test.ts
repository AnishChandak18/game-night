import { describeGroup, initialsOf } from "./names.ts";

describe("initialsOf", () => {
  it("takes the first letter for one-letter avatars", () => {
    expect(initialsOf("riya", 1)).toBe("R");
  });

  it("takes the first two letters of a single name", () => {
    expect(initialsOf("Anish", 2)).toBe("AN");
  });

  it("takes first and last initials of a two-word name", () => {
    expect(initialsOf("Kabir Singh", 2)).toBe("KS");
  });

  it("copes with blank names", () => {
    expect(initialsOf("   ", 2)).toBe("?");
    expect(initialsOf("", 1)).toBe("?");
  });
});

describe("describeGroup", () => {
  it("lists short groups in full", () => {
    expect(describeGroup(["Riya"], 3)).toBe("Riya");
    expect(describeGroup(["Riya", "Anish"], 3)).toBe("Riya and Anish");
    expect(describeGroup(["Riya", "Anish", "Kabir"], 3)).toBe("Riya, Anish and Kabir");
  });

  it("summarises the overflow", () => {
    expect(describeGroup(["Riya", "Anish", "Kabir", "Meera", "Dev"], 3)).toBe("Riya, Anish, Kabir and 2 more");
  });
});
