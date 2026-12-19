import { useEffect, useState } from "react";
import { countOf } from "../core/countOf.ts";
import type { Crew } from "../core/crews.ts";
import { useGameNight } from "../core/gameNightContext.ts";
import { games } from "../core/games.ts";
import { headToHead, nightsWon, roundsByGame } from "../core/nights.ts";
import type { RoundFacts, RoundRecord } from "../core/rounds.ts";
import { championIds, totalPoints } from "../core/stats.ts";
import { useCrewRounds } from "../core/useCrewRounds.ts";
import { Avatar } from "../ui/Avatar.tsx";
import { ButtonLink } from "../ui/Button.tsx";
import { ChipGroup } from "../ui/Chip.tsx";
import { cssColour } from "../ui/colours.ts";
import { Crown } from "../ui/Crown.tsx";
import { IconLink } from "../ui/IconButton.tsx";
import { StickerCard } from "../ui/StickerCard.tsx";
import styles from "./CrewStats.module.css";

const playedGames: readonly RoundFacts["game"][] = ["forehead", "mafia", "imposter", "charades"];

function HeadToHead({ crew, rounds }: { crew: Crew; rounds: readonly RoundRecord[] }) {
  const [pair, setPair] = useState<[string | undefined, string | undefined]>([undefined, undefined]);
  const first = crew.players.find((player) => player.id === pair[0]) ?? crew.players[0];
  const others = crew.players.filter((player) => player.id !== first?.id);
  const second = others.find((player) => player.id === pair[1]) ?? others[0];
  if (!first || !second) return null;

  const { firstAhead, secondAhead, level } = headToHead(rounds, first.id, second.id);
  const nightsTogether = firstAhead + secondAhead + level;

  return (
    <section className={styles.section} aria-labelledby="head-to-head">
      <h2 id="head-to-head" className={styles.sectionTitle}>
        Head-to-head
      </h2>
      <ChipGroup
        label="First player"
        scroll
        value={first.id}
        options={crew.players.map((player) => ({ value: player.id, label: player.name }))}
        onChange={(id) => {
          setPair([id, id === second.id ? first.id : second.id]);
        }}
      />
      <ChipGroup
        label="Second player"
        scroll
        value={second.id}
        options={others.map((player) => ({ value: player.id, label: player.name }))}
        onChange={(id) => {
          setPair([first.id, id]);
        }}
      />
      <StickerCard role="status" className={styles.versus}>
        {nightsTogether === 0 ? (
          <p className={styles.hint}>
            {first.name} and {second.name} haven&apos;t played on the same night yet.
          </p>
        ) : (
          <>
            <div className={styles.versusSide}>
              <span className={styles.versusName}>{first.name}</span>
              <span className={styles.versusScore}>{firstAhead}</span>
            </div>
            <div className={styles.versusSide}>
              <span className={styles.versusName}>{second.name}</span>
              <span className={styles.versusScore}>{secondAhead}</span>
            </div>
            <p className={styles.hint}>
              Nights finished ahead, out of {nightsTogether} together{level > 0 ? `. Level on ${String(level)}` : ""}.
            </p>
          </>
        )}
      </StickerCard>
    </section>
  );
}

export function CrewStats() {
  const { activeCrew, statsByPlayer, status } = useGameNight();
  const crewRounds = useCrewRounds();

  useEffect(() => {
    document.title = "Crew stats";
  }, []);

  if (status === "loading" || (activeCrew && !crewRounds)) return null;

  const players = activeCrew?.players ?? [];
  const playerIds = players.map((player) => player.id);
  const rounds = crewRounds?.rounds ?? [];
  const champions = championIds(playerIds, statsByPlayer);
  const won = nightsWon(rounds, playerIds);
  const played = roundsByGame(rounds);
  const pointsOf = (id: string) => totalPoints(statsByPlayer.get(id));
  const ranked = [...players].sort((a, b) => pointsOf(b.id) - pointsOf(a.id));
  const pointsInHistory = rounds.reduce(
    (sum, round) => sum + playerIds.reduce((inRound, id) => inRound + (round.points[id] ?? 0), 0),
    0,
  );
  const hasOlderPoints = playerIds.reduce((sum, id) => sum + pointsOf(id), 0) > pointsInHistory;

  return (
    <main className={styles.screen}>
      <header className={styles.header}>
        <IconLink to="/crew" icon="back" label="Back to crew" />
        <div>
          <h1 className={styles.title}>Crew stats</h1>
          {activeCrew && <div className={styles.crewName}>{activeCrew.name}</div>}
        </div>
      </header>

      {activeCrew && players.length > 0 ? (
        <>
          <section className={styles.section} aria-labelledby="all-time">
            <h2 id="all-time" className={styles.sectionTitle}>
              All-time points
            </h2>
            <ol className={styles.ranking}>
              {ranked.map((player) => (
                <li key={player.id} className={styles.row}>
                  <Avatar name={player.name} colour={player.colour} decorative />
                  <span className={styles.person}>
                    <span className={styles.name}>{player.name}</span>
                    {champions.has(player.id) && (
                      <>
                        <Crown size={22} />
                        <span className={styles.hidden}>champion</span>
                      </>
                    )}
                    <span className={styles.nights}>{countOf(won.get(player.id) ?? 0, "night")} won</span>
                  </span>
                  <span className={styles.points}>
                    {pointsOf(player.id)}
                    <span className={styles.hidden}> points</span>
                  </span>
                </li>
              ))}
            </ol>
          </section>

          <section className={styles.section} aria-labelledby="rounds-played">
            <h2 id="rounds-played" className={styles.sectionTitle}>
              Rounds played
            </h2>
            <ul className={styles.games}>
              {playedGames.map((gameId) => (
                <li key={gameId} className={styles.game}>
                  <span className={styles.swatch} style={{ background: cssColour(games[gameId].colour) }} aria-hidden="true" />
                  <span className={styles.name}>{games[gameId].name}</span>
                  <span className={styles.points}>{played[gameId]}</span>
                </li>
              ))}
            </ul>
            {hasOlderPoints && (
              <p className={styles.hint}>
                Games from before the app kept a history count towards points, but not towards nights or rounds.
              </p>
            )}
          </section>

          <HeadToHead key={activeCrew.id} crew={activeCrew} rounds={rounds} />
          <p className={styles.hint}>A night counts once the crew has played 3 rounds.</p>
        </>
      ) : (
        <>
          <p className={styles.hint}>Add who&apos;s playing first. Points and nights won show up here.</p>
          <div className={styles.spacer} />
          <ButtonLink to="/crew" size="hero" fullWidth trailingIcon="arrowRight">
            Add players
          </ButtonLink>
        </>
      )}
    </main>
  );
}
