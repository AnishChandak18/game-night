import { useState, type ReactNode } from "react";
import type { AnswerKind } from "../../../decks/questionPairs.ts";
import { Button } from "../../../ui/Button.tsx";
import { StickerCard } from "../../../ui/StickerCard.tsx";
import { TextField } from "../../../ui/TextField.tsx";
import { cleanAnswer, MAX_ANSWER_LENGTH } from "../rules.ts";
import styles from "./Imposter.module.css";

interface AnswerScreenProps {
  playerName: string;
  question: string;
  kind: AnswerKind;
  skipButton: ReactNode;
  onAnswer: (text: string) => void;
}

export function AnswerScreen({ playerName, question, kind, skipButton, onAnswer }: AnswerScreenProps) {
  const [text, setText] = useState("");
  const isEmpty = cleanAnswer(text) === "";

  return (
    <form
      className={styles.form}
      onSubmit={(event) => {
        event.preventDefault();
        if (!isEmpty) onAnswer(text);
      }}
    >
      <StickerCard hero shadow="lg" colour="paper">
        <h1 className={styles.question}>{question}</h1>
        <p className={styles.cardNote}>Keep it secret, {playerName}. Everyone sees the answers later.</p>
      </StickerCard>
      <TextField
        label="Your answer"
        value={text}
        maxLength={MAX_ANSWER_LENGTH}
        inputMode={kind === "number" ? "numeric" : "text"}
        onChange={setText}
      />
      <Button type="submit" variant="accent" size="hero" fullWidth disabled={isEmpty} trailingIcon="arrowRight">
        Lock it in
      </Button>
      {skipButton}
    </form>
  );
}
