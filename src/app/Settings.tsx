import { useEffect, useState } from "react";
import { useNavigate } from "react-router";
import { APP_NAME } from "../core/appInfo.ts";
import { useGameNight } from "../core/gameNightContext.ts";
import { Button } from "../ui/Button.tsx";
import { IconLink } from "../ui/IconButton.tsx";
import { Sheet, SheetActions } from "../ui/Sheet.tsx";
import { Switch } from "../ui/Switch.tsx";
import styles from "./Settings.module.css";

export function Settings() {
  const { settings, updateSettings, resetAllData } = useGameNight();
  const [confirmingReset, setConfirmingReset] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    document.title = `Settings · ${APP_NAME}`;
  }, []);

  return (
    <main className={styles.screen}>
      <header className={styles.header}>
        <IconLink to="/" icon="back" label="Back to home" />
        <h1 className={styles.title}>Settings</h1>
      </header>

      <h2 className={styles.sectionTitle}>During games</h2>
      <Switch
        label="Sound"
        hint="Countdown beeps and buzzers"
        checked={settings.soundOn}
        onChange={(soundOn) => {
          updateSettings({ soundOn });
        }}
      />
      <Switch
        label="Vibration"
        hint="Buzz on correct, pass and time up"
        checked={settings.vibrationOn}
        onChange={(vibrationOn) => {
          updateSettings({ vibrationOn });
        }}
      />

      <h2 className={styles.sectionTitle}>Data</h2>
      <p className={styles.about}>
        Names, scores and answers stay on this phone, unless you share a picture of your awards. When you&apos;re
        online, the app sends anonymous counts to Vercel, which hosts it: which screens were opened, whether it was
        installed, and basics like phone type, city and the site that linked here.
      </p>
      <Button
        variant="secondary"
        fullWidth
        onClick={() => {
          setConfirmingReset(true);
        }}
      >
        Reset all data
      </Button>

      <Sheet
        open={confirmingReset}
        title="Reset everything?"
        description="Every crew, player and score on this phone is deleted. This can't be undone."
        onClose={() => {
          setConfirmingReset(false);
        }}
      >
        <SheetActions>
          <Button
            size="hero"
            fullWidth
            onClick={() => {
              void resetAllData().then(() => {
                setConfirmingReset(false);
                void navigate("/");
              });
            }}
          >
            Delete everything
          </Button>
          <Button
            variant="ghost"
            fullWidth
            onClick={() => {
              setConfirmingReset(false);
            }}
          >
            Cancel
          </Button>
        </SheetActions>
      </Sheet>
    </main>
  );
}
