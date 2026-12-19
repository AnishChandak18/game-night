import { useEffect, useState } from "react";
import { APP_NAME } from "../core/appInfo.ts";
import { nightAwards } from "../core/awards.ts";
import { countOf } from "../core/countOf.ts";
import type { Crew } from "../core/crews.ts";
import { useGameNight } from "../core/gameNightContext.ts";
import { MIN_ROUNDS_FOR_A_NIGHT, nightChampions } from "../core/nights.ts";
import type { RoundRecord } from "../core/rounds.ts";
import { sharePicture } from "../core/share.ts";
import { useCrewRounds } from "../core/useCrewRounds.ts";
import { Button, ButtonLink } from "../ui/Button.tsx";
import { Crown } from "../ui/Crown.tsx";
import { cx } from "../ui/cx.ts";
import { Icon } from "../ui/Icon.tsx";
import { IconLink } from "../ui/IconButton.tsx";
import { describeGroup } from "../ui/names.ts";
import { StickerCard } from "../ui/StickerCard.tsx";
import styles from "./Awards.module.css";
import { awardLooks } from "./awardLooks.ts";
import { drawAwardsPicture } from "./awardsPicture.ts";

const tilts = [-1.5, 1.5, 1, -1];

function nameSize(name: string): string | undefined {
  if (name.length > 16) return styles.longName;
  return name.length > 8 ? styles.mediumName : undefined;
}

function Confetti() {
  return (
    <svg className={styles.confetti} width="390" height="300" viewBox="0 0 390 300" aria-hidden="true">
      <rect x="30" y="76" width="10" height="18" rx="2" fill="var(--red)" transform="rotate(-20 35 85)" />
      <rect x="340" y="40" width="10" height="18" rx="2" fill="var(--teal)" transform="rotate(25 345 49)" />
      <circle cx="12" cy="250" r="6" fill="var(--violet)" />
      <circle cx="378" cy="230" r="6" fill="var(--yellow)" stroke="var(--ink)" strokeWidth="2" />
      <rect x="366" y="130" width="10" height="18" rx="2" fill="var(--violet)" transform="rotate(40 371 139)" />
    </svg>
  );
}

function AwardsNight({ crew, rounds }: { crew: Crew; rounds: readonly RoundRecord[] }) {
  const [notice, setNotice] = useState("");
  const [isSharing, setIsSharing] = useState(false);

  const playerIds = crew.players.map((player) => player.id);
  const namesOf = (ids: readonly string[]) =>
    describeGroup(
      crew.players.filter((player) => ids.includes(player.id)).map((player) => player.name),
      ids.length,
    );
  const champions = nightChampions(rounds, playerIds);
  const champion = champions && {
    name: namesOf(champions.playerIds),
    label: champions.playerIds.length > 1 ? "Champions of the night" : "Champion of the night",
    summary: `${countOf(champions.points, "point")}${champions.playerIds.length > 1 ? " each" : ""} · ${countOf(rounds.length, "round")}`,
  };
  const awards = nightAwards(rounds, playerIds).map(({ id, playerIds: winners, reason }) => ({
    id,
    ...awardLooks[id],
    detail: `${namesOf(winners)} · ${reason}`,
  }));

  async function share() {
    setIsSharing(true);
    setNotice("");
    try {
      const picture = await drawAwardsPicture({ crewName: crew.name, appName: APP_NAME, champion, awards });
      if ((await sharePicture(picture)) === "downloaded") setNotice("Picture saved. Find it in your downloads.");
    } catch (error) {
      console.error("Could not share the awards", error);
      setNotice("The picture couldn't be made. Take a screenshot instead.");
    } finally {
      setIsSharing(false);
    }
  }

  return (
    <>
      {champion ? (
        <section className={styles.champion} aria-label="Champion of the night">
          <Crown size={64} className={styles.crown} />
          <div className={styles.championLabel}>{champion.label}</div>
          <div className={cx(styles.championName, nameSize(champion.name))}>{champion.name}</div>
          <div className={styles.championSummary}>{champion.summary}</div>
        </section>
      ) : (
        <p className={styles.lead}>Nobody has scored a point tonight, so the crown is still free.</p>
      )}

      {awards.length > 0 && (
        <ul className={styles.awards} aria-label="Awards">
          {awards.map((award, index) => (
            <StickerCard key={award.id} as="li" colour={award.colour} shadow="sm" tiltDegrees={tilts[index] ?? 0}>
              <Icon name={award.icon} size={26} strokeWidth={2.4} />
              <h2 className={styles.awardTitle}>{award.title}</h2>
              <p className={styles.awardDetail}>{award.detail}</p>
            </StickerCard>
          ))}
        </ul>
      )}

      <div className={styles.spacer} />
      <p role="status" className={styles.notice}>
        {notice}
      </p>
      <div className={styles.actions}>
        <Button
          variant="secondary"
          size="hero"
          leadingIcon="share"
          disabled={isSharing}
          onClick={() => {
            void share();
          }}
        >
          Share
        </Button>
        <ButtonLink to="/" variant="dark" size="hero" className={styles.oneMore}>
          Bas ek aur round
        </ButtonLink>
      </div>
    </>
  );
}

export function Awards() {
  const { activeCrew, status } = useGameNight();
  const crewRounds = useCrewRounds();

  useEffect(() => {
    document.title = `Tonight's Awards · ${APP_NAME}`;
  }, []);

  if (status === "loading" || (activeCrew && !crewRounds)) return null;
  const tonight = crewRounds?.tonight ?? [];
  const roundsNeeded = MIN_ROUNDS_FOR_A_NIGHT - tonight.length;

  return (
    <main className={styles.screen}>
      <Confetti />
      <header className={styles.header}>
        <IconLink to="/" icon="back" label="Back to home" className={styles.back} />
        {activeCrew && <div className={styles.eyebrow}>{activeCrew.name} presents</div>}
        <h1 className={styles.title}>Tonight&apos;s Awards</h1>
      </header>
      {activeCrew && roundsNeeded <= 0 ? (
        <AwardsNight crew={activeCrew} rounds={tonight} />
      ) : (
        <>
          <p className={styles.lead}>
            {tonight.length === 0
              ? `Play ${String(MIN_ROUNDS_FOR_A_NIGHT)} rounds together to open tonight's awards. Any games count.`
              : `Play ${countOf(roundsNeeded, "more round")} to open tonight's awards.`}
          </p>
          <div className={styles.spacer} />
          <ButtonLink to="/" size="hero" fullWidth trailingIcon="arrowRight">
            Pick a game
          </ButtonLink>
        </>
      )}
    </main>
  );
}
