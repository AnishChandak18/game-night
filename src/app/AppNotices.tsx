import { useState } from "react";
import { usePendingUpdate } from "../core/appUpdate.ts";
import { APP_NAME } from "../core/appInfo.ts";
import { useGameNight } from "../core/gameNightContext.ts";
import { promptInstall, useInstallOffer } from "../core/install.ts";
import { Button } from "../ui/Button.tsx";
import { Icon } from "../ui/Icon.tsx";
import { IconButton } from "../ui/IconButton.tsx";
import { StickerCard } from "../ui/StickerCard.tsx";
import styles from "./AppNotices.module.css";

function UpdateNotice({ applyUpdate }: { applyUpdate: () => Promise<void> }) {
  const [updating, setUpdating] = useState(false);
  return (
    <StickerCard as="section" colour="yellow" padded={false} className={styles.notice} aria-label="Update">
      <span className={styles.text}>
        <span className={styles.title}>New version ready</span>
        Update now. It takes a second.
      </span>
      <Button
        variant="dark"
        className={styles.action}
        disabled={updating}
        onClick={() => {
          setUpdating(true);
          void applyUpdate();
        }}
      >
        Update
      </Button>
    </StickerCard>
  );
}

function InstallNotice() {
  const offer = useInstallOffer();
  const { settings, updateSettings, status } = useGameNight();
  if (offer === "none" || status !== "ready" || settings.installHintDismissed) return null;

  const dismiss = () => {
    updateSettings({ installHintDismissed: true });
  };

  return (
    <StickerCard as="section" padded={false} className={styles.notice} aria-label={`Install ${APP_NAME}`}>
      <span className={styles.icon} aria-hidden="true">
        <Icon name="download" />
      </span>
      {offer === "prompt" ? (
        <>
          <span className={styles.text}>
            <span className={styles.title}>Install {APP_NAME}</span>
            Opens full screen and plays offline.
          </span>
          <Button
            variant="dark"
            className={styles.action}
            onClick={() => {
              void promptInstall();
            }}
          >
            Install
          </Button>
        </>
      ) : (
        <span className={styles.text}>
          <span className={styles.title}>Add to your Home Screen</span>
          Tap Share
          <Icon name="share" size={16} className={styles.inlineIcon} aria-label="(the square with an arrow)" />
          then <strong>Add to Home Screen</strong>. It then plays offline.
        </span>
      )}
      <IconButton icon="close" label="Hide this tip" onClick={dismiss} />
    </StickerCard>
  );
}

export function AppNotices() {
  const applyUpdate = usePendingUpdate();
  if (applyUpdate) return <UpdateNotice applyUpdate={applyUpdate} />;
  return <InstallNotice />;
}
