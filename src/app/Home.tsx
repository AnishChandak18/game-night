import { useEffect, type ReactNode } from "react";
import { Link } from "react-router";
import { APP_NAME } from "../core/appInfo.ts";
import { useGameNight } from "../core/gameNightContext.ts";
import { MIN_ROUNDS_FOR_A_NIGHT } from "../core/nights.ts";
import { useCrewRounds } from "../core/useCrewRounds.ts";
import { useUnfinishedGames } from "../core/useUnfinishedGames.ts";
import { games, type GameInfo } from "../core/games.ts";
import { AvatarStack } from "../ui/Avatar.tsx";
import { Badge } from "../ui/Chip.tsx";
import { cx } from "../ui/cx.ts";
import { Icon } from "../ui/Icon.tsx";
import { IconLink } from "../ui/IconButton.tsx";
import { Crown } from "../ui/Crown.tsx";
import { StickerCard } from "../ui/StickerCard.tsx";
import { AppNotices } from "./AppNotices.tsx";
import { Awning, CharadesArt, ForeheadArt, ImposterArt, MafiaArt } from "./GameArt.tsx";
import styles from "./Home.module.css";

const weekdayFormat = new Intl.DateTimeFormat("en-IN", { weekday: "long" });

function CrewPill() {
  const { activeCrew, status } = useGameNight();
  if (status === "loading") return <div className={cx(styles.crewPill, styles.crewPillEmpty)} aria-hidden="true" />;

  const players = activeCrew?.players ?? [];
  if (players.length === 0) {
    return (
      <Link to="/crew" className={cx(styles.crewPill, styles.crewPillEmpty)}>
        <Icon name="plus" />
        <span className={styles.crewSummary}>Add who&apos;s playing</span>
        <span className={styles.crewEdit}>Start</span>
      </Link>
    );
  }

  return (
    <Link to="/crew" className={styles.crewPill} aria-label={`${players.length} playing tonight. Edit crew`}>
      <AvatarStack people={players} />
      <span className={styles.crewSummary}>{players.length} playing tonight</span>
      <span className={styles.crewEdit}>Edit</span>
    </Link>
  );
}

function AwardsCard() {
  const roundsTonight = useCrewRounds()?.tonight.length ?? 0;
  if (roundsTonight < MIN_ROUNDS_FOR_A_NIGHT) return null;
  return (
    <Link to="/awards" className={cx(styles.crewPill, styles.awardsCard)}>
      <Crown size={38} />
      <span className={styles.crewSummary}>
        <span className={styles.cardTitle}>Tonight&apos;s awards</span>
        {roundsTonight} rounds played
      </span>
      <Icon name="arrowRight" />
    </Link>
  );
}

function ContinueCard() {
  const [waiting] = useUnfinishedGames();
  if (!waiting) return null;
  return (
    <Link to={`/play/${waiting.gameId}`} className={styles.crewPill}>
      <Icon name="play" />
      <span className={styles.crewSummary}>
        <span className={styles.cardTitle}>Continue {games[waiting.gameId].name}</span>
        Your game is waiting
      </span>
      <Icon name="arrowRight" />
    </Link>
  );
}

function FeaturedMafia() {
  const { activeCrew } = useGameNight();
  const mafia = games.mafia;
  const crewSize = activeCrew?.players.length ?? 0;
  const suitsCrew = crewSize >= mafia.minPlayers && crewSize <= mafia.maxPlayers;
  return (
    <Link to="/play/mafia" className={styles.featuredLink}>
      <StickerCard colour="ink" shadowColour="red" shadow="lg" padded={false} className={styles.featured}>
        <MafiaArt className={styles.featuredArt} />
        <Badge colour="yellow">{suitsCrew ? `Perfect for ${crewSize}` : "The big one"}</Badge>
        <div className={styles.featuredName}>{mafia.name}</div>
        <div className={styles.featuredTagline}>{mafia.tagline}</div>
        <div className={styles.featuredMeta}>
          {mafia.playersLabel} · {mafia.lengthLabel}
        </div>
      </StickerCard>
    </Link>
  );
}

interface GameTileProps {
  game: GameInfo;
  art: ReactNode;
}

function GameTile({ game, art }: GameTileProps) {
  const isPlayable = game.availability === "playable";
  const content = (
    <>
      {art}
      {!isPlayable && (
        <span className={styles.tileBadge}>
          <Badge>Soon</Badge>
        </span>
      )}
      <span className={styles.tileText}>
        <span className={styles.tileName}>{game.name}</span>
        <span className={styles.tileMeta} style={{ display: "block" }}>
          {game.playersLabel} · {game.lengthLabel}
        </span>
      </span>
    </>
  );

  const tileStyle = { background: `var(--${game.colour})`, border: "var(--border)", boxShadow: "var(--shadow-md)" };

  if (isPlayable) {
    return (
      <Link to={`/play/${game.id}`} className={styles.tile} style={tileStyle}>
        {content}
      </Link>
    );
  }
  return (
    <div className={styles.tile} style={tileStyle} aria-label={`${game.name}, coming soon`} role="group">
      {content}
    </div>
  );
}

function AntakshariTile() {
  const game = games.antakshari;
  return (
    <StickerCard
      dashed
      padded={false}
      className={cx(styles.tile, styles.antakshari)}
      role="group"
      aria-label={`${game.name}, coming after launch`}
    >
      <span className={styles.antakshariBadge}>
        <Badge>Soon</Badge>
      </span>
      <Icon name="music" size={40} strokeWidth={2.2} className={styles.antakshariIcon} />
      <span className={styles.tileText}>
        <span className={styles.tileName}>{game.name}</span>
        <span className={styles.tileMeta} style={{ display: "block" }}>
          {game.lengthLabel}
        </span>
      </span>
    </StickerCard>
  );
}

export function Home() {
  const { activeCrew, status } = useGameNight();
  const [firstWord, ...otherWords] = APP_NAME.split(" ");

  useEffect(() => {
    document.title = APP_NAME;
  }, []);

  return (
    <main className={styles.screen}>
      <Awning />

      <header className={styles.header}>
        <div>
          <div className={styles.eyebrow}>
            {weekdayFormat.format(new Date())}
            {activeCrew ? ` · ${activeCrew.name}` : ""}
          </div>
          <h1 className={styles.title} aria-label={APP_NAME}>
            {firstWord}
            {otherWords.length > 0 && (
              <>
                <br />
                {otherWords.join(" ")}
              </>
            )}
          </h1>
        </div>
        <IconLink to="/settings" icon="settings" label="Settings" iconStrokeWidth={2.2} />
      </header>

      {status === "error" && (
        <p className={styles.loadError} role="alert">
          Saved crews couldn&apos;t load on this browser. You can still play, but nothing will be remembered.
        </p>
      )}

      <AppNotices />
      <CrewPill />
      <ContinueCard />
      <AwardsCard />
      <FeaturedMafia />

      <div className={styles.grid}>
        <GameTile game={games.forehead} art={<ForeheadArt className={styles.tileArt} />} />
        <GameTile game={games.imposter} art={<ImposterArt className={styles.tileArt} />} />
        <GameTile game={games.charades} art={<CharadesArt className={styles.tileArt} />} />
        <AntakshariTile />
      </div>
    </main>
  );
}
