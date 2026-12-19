import { useState, type SubmitEvent } from "react";
import { nameErrorMessages } from "../core/crews.ts";
import type { NameError } from "../core/players.ts";
import { Button } from "../ui/Button.tsx";
import { SheetActions } from "../ui/Sheet.tsx";
import { TextField } from "../ui/TextField.tsx";

interface NameFormProps {
  label: string;
  initialValue?: string;
  maxLength: number;
  submitLabel: string;
  onSubmit: (name: string) => NameError | null;
  onDone: () => void;
  keepOpenAfterSubmit?: boolean;
  secondaryAction?: { label: string; onClick: () => void } | undefined;
}

export function NameForm({
  label,
  initialValue = "",
  maxLength,
  submitLabel,
  onSubmit,
  onDone,
  keepOpenAfterSubmit = false,
  secondaryAction,
}: NameFormProps) {
  const [value, setValue] = useState(initialValue);
  const [error, setError] = useState<NameError | null>(null);
  const [lastAdded, setLastAdded] = useState<string | null>(null);

  const canFinish = keepOpenAfterSubmit && lastAdded !== null;

  function finish() {
    const result = value.trim() === "" ? null : onSubmit(value);
    setError(result);
    if (!result) onDone();
  }

  function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const result = onSubmit(value);
    setError(result);
    if (result) return;
    if (keepOpenAfterSubmit) {
      setLastAdded(value.trim());
      setValue("");
    } else {
      onDone();
    }
  }

  return (
    <form onSubmit={submit} style={{ display: "contents" }}>
      <TextField
        label={label}
        value={value}
        maxLength={maxLength}
        onChange={(next) => {
          setValue(next);
          setError(null);
        }}
        error={error ? nameErrorMessages[error] : null}
      />
      {lastAdded && (
        <p role="status" style={{ margin: 0, fontWeight: 700 }}>
          Added {lastAdded}. Add the next one, or tap Done.
        </p>
      )}
      <SheetActions>
        <Button type="submit" size="hero" fullWidth>
          {submitLabel}
        </Button>
        {secondaryAction && (
          <Button variant="secondary" fullWidth onClick={secondaryAction.onClick}>
            {secondaryAction.label}
          </Button>
        )}
        <Button variant="ghost" fullWidth onClick={canFinish ? finish : onDone}>
          {canFinish ? "Done" : "Cancel"}
        </Button>
      </SheetActions>
    </form>
  );
}
