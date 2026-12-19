import { answerKinds, questionPairs } from "./questionPairs.ts";

describe("question pairs", () => {
  it("has 60 pairs with unique ids and known kinds", () => {
    expect(questionPairs).toHaveLength(60);
    expect(new Set(questionPairs.map((pair) => pair.id)).size).toBe(60);
    for (const pair of questionPairs) expect(answerKinds).toContain(pair.kind);
  });

  it("never repeats a question, and every one is short enough for the card", () => {
    const questions = questionPairs.flatMap((pair) => [pair.real.en, pair.imposter.en]);
    expect(new Set(questions.map((question) => question.toLocaleLowerCase())).size).toBe(120);
    for (const question of questions) {
      expect(question).toMatch(/\?$/);
      expect(question.length).toBeLessThanOrEqual(70);
    }
  });

  it("keeps a Hinglish slot on both sides", () => {
    for (const pair of questionPairs) {
      expect(pair.real).toHaveProperty("hi");
      expect(pair.imposter).toHaveProperty("hi");
    }
  });
});
