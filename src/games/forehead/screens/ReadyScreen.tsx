import { Button } from "../../../ui/Button.tsx";
import { Icon, type IconName } from "../../../ui/Icon.tsx";
import styles from "./Forehead.module.css";
import { Sunburst } from "./Sunburst.tsx";

interface ReadyScreenProps {
  guesserName: string;
  roundLabel: string;
  onStart: () => void;
  onBack: () => void;
}

const steps: { icon: IconName; text: string }[] = [
  { icon: "eye", text: "Hold the phone on your forehead, screen facing your friends." },
  { icon: "arrowDown", text: "Got it? Tilt the phone down, or tap the bottom half." },
  { icon: "arrowUp", text: "Stuck? Tilt it up, or tap the top half, to pass." },
];

export function ReadyScreen({ guesserName, roundLabel, onStart, onBack }: ReadyScreenProps) {
  return (
    <main className={styles.ready}>
      <Sunburst className={styles.sunburst} />
      <div className={styles.readyContent}>
        <div className={styles.readyMeta}>{roundLabel}</div>
        <div className={styles.spacer} />
        <div className={styles.readyEyebrow}>Pass the phone to</div>
        <h1 className={styles.readyName}>{guesserName}</h1>
        <ol className={styles.steps}>
          {steps.map((step) => (
            <li key={step.icon} className={styles.step}>
              <span className={styles.stepIcon} aria-hidden="true">
                <Icon name={step.icon} size={20} strokeWidth={2.6} />
              </span>
              {step.text}
            </li>
          ))}
        </ol>
        <div className={styles.spacer} />
        <div className={styles.readyActions}>
          <Button size="hero" fullWidth onClick={onStart}>
            Start
          </Button>
          <Button variant="ghost" fullWidth onClick={onBack}>
            Back
          </Button>
        </div>
      </div>
    </main>
  );
}
