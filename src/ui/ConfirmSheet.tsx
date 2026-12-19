import { Button } from "./Button.tsx";
import { Sheet, SheetActions } from "./Sheet.tsx";

interface ConfirmSheetProps {
  open: boolean;
  title: string;
  description: string;
  confirmLabel: string;
  cancelLabel?: string;
  onConfirm: () => void;
  onClose: () => void;
}

export function ConfirmSheet({
  open,
  title,
  description,
  confirmLabel,
  cancelLabel = "Keep playing",
  onConfirm,
  onClose,
}: ConfirmSheetProps) {
  return (
    <Sheet open={open} title={title} description={description} onClose={onClose}>
      <SheetActions>
        <Button size="hero" fullWidth onClick={onConfirm}>
          {confirmLabel}
        </Button>
        <Button variant="ghost" fullWidth onClick={onClose}>
          {cancelLabel}
        </Button>
      </SheetActions>
    </Sheet>
  );
}
