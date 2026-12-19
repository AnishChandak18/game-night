import { Button } from "../../../ui/Button.tsx";
import { Icon } from "../../../ui/Icon.tsx";
import styles from "./Forehead.module.css";

interface TurnScreenProps {
  onPlayUpright: () => void;
  onBack: () => void;
}

export function TurnScreen({ onPlayUpright, onBack }: TurnScreenProps) {
  return (
    <main className={styles.turn}>
      <div className={styles.spacer} />
      <Icon name="arrowRight" size={48} className={styles.rotateIcon} />
      <h1 className={styles.turnTitle}>Turn your phone sideways</h1>
      <p className={styles.turnText}>
        The countdown starts by itself. If the screen doesn&apos;t turn, switch off your phone&apos;s rotation lock.
      </p>
      <div className={styles.spacer} />
      <div className={styles.turnActions}>
        <Button variant="secondary" size="hero" fullWidth onClick={onPlayUpright}>
          Play upright instead
        </Button>
        <Button variant="ghost" fullWidth className={styles.onInk} onClick={onBack}>
          Back
        </Button>
      </div>
    </main>
  );
}
