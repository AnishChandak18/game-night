import { useState, type ReactNode } from "react";
import type { AnswerKind } from "../../../decks/questionPairs.ts";
import { Button } from "../../../ui/Button.tsx";
import { StickerCard } from "../../../ui/StickerCard.tsx";
import { TextField } from "../../../ui/TextField.tsx";
import { useHold } from "../../../ui/useHold.ts";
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
  const { isHolding, holdProps } = useHold();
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
        <h1 className={styles.question}>{isHolding ? question : `Your answer, ${playerName}`}</h1>
        <p className={styles.cardNote}>Your question is hidden while you type. Everyone sees the answers later.</p>
        <Button variant="secondary" fullWidth leadingIcon="eye" className={styles.holdQuestion} {...holdProps}>
          Hold to see the question
        </Button>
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
