import { useState } from "react";
import { Button } from "./Button.tsx";
import type { ButtonVariant } from "./buttonClasses.ts";
import type { TilePerson } from "./PlayerTile.tsx";
import { Sheet, SheetActions } from "./Sheet.tsx";
import { VotePicker } from "./VotePicker.tsx";

interface EndGameSheetProps {
  open: boolean;
  description: string;
  leavers: readonly TilePerson[];
  leavingDescription: string;
  confirmVariant?: ButtonVariant;
  onLeave: (playerId: string) => void;
  onEnd: () => void;
  onClose: () => void;
}

export function EndGameSheet({
  open,
  description,
  leavers,
  leavingDescription,
  confirmVariant,
  onLeave,
  onEnd,
  onClose,
}: EndGameSheetProps) {
  const [choosing, setChoosing] = useState(false);
  const close = () => {
    setChoosing(false);
    onClose();
  };

  if (choosing) {
    return (
      <Sheet open={open} title="Who's leaving?" description={leavingDescription} onClose={close}>
        <VotePicker
          label="Who's leaving?"
          candidates={leavers}
          confirmLabel={(name) => `Play on without ${name}`}
          confirmVariant={confirmVariant}
          onConfirm={(playerId) => {
            close();
            if (playerId) onLeave(playerId);
          }}
        />
        <Button variant="ghost" fullWidth onClick={close}>
          Keep playing
        </Button>
      </Sheet>
    );
  }

  return (
    <Sheet open={open} title="End this game?" description={description} onClose={close}>
      <SheetActions>
        <Button
          variant={confirmVariant}
          size="hero"
          fullWidth
          onClick={() => {
            close();
            onEnd();
          }}
        >
          End game
        </Button>
        {leavers.length > 0 && (
          <Button
            variant="secondary"
            fullWidth
            onClick={() => {
              setChoosing(true);
            }}
          >
            Someone&apos;s leaving
          </Button>
        )}
        <Button variant="ghost" fullWidth onClick={close}>
          Keep playing
        </Button>
      </SheetActions>
    </Sheet>
  );
}
