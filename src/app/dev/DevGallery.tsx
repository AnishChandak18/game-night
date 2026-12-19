import { useEffect, useState } from "react";
import { startClock } from "../../core/discussionClock.ts";
import { games } from "../../core/games.ts";
import { seatingProblem, toggleSittingOut } from "../../core/seating.ts";
import { Avatar, AvatarStack } from "../../ui/Avatar.tsx";
import { Button, ButtonLink } from "../../ui/Button.tsx";
import { Badge, Chip, ChipGroup } from "../../ui/Chip.tsx";
import { colours, playerColours, textColourOn, type SurfaceColour } from "../../ui/colours.ts";
import { contrastRatio } from "../../ui/contrast.ts";
import { Crown } from "../../ui/Crown.tsx";
import { Icon } from "../../ui/Icon.tsx";
import { IconButton } from "../../ui/IconButton.tsx";
import { iconNames } from "../../ui/iconPaths.tsx";
import { DiscussionTimer } from "../../ui/DiscussionTimer.tsx";
import { PassRound } from "../../ui/PassRound.tsx";
import { PassScreen } from "../../ui/PassScreen.tsx";
import { PlayerPicker } from "../../ui/PlayerPicker.tsx";
import { StickerCard, type ShadowSize } from "../../ui/StickerCard.tsx";
import { Timer } from "../../ui/Timer.tsx";
import { VotePicker } from "../../ui/VotePicker.tsx";
import styles from "./DevGallery.module.css";

const surfaces: SurfaceColour[] = ["paper", "ink", "red", "yellow", "teal", "violet", "pink", "white"];
const shadowSizes: ShadowSize[] = ["sm", "md", "lg", "xl"];
const samplePeople = ["Riya", "Anish", "Kabir", "Meera", "Dev", "Sana", "Vikram"].map((name, index) => ({
  id: name,
  name,
  colour: playerColours[index % playerColours.length] ?? "yellow",
}));

function hexOf(surface: SurfaceColour): string {
  return colours[surface];
}

function useCountdown(startSeconds: number) {
  const [secondsLeft, setSecondsLeft] = useState(startSeconds);
  useEffect(() => {
    const interval = window.setInterval(() => {
      setSecondsLeft((current) => (current <= 0 ? startSeconds : current - 1));
    }, 1000);
    return () => {
      window.clearInterval(interval);
    };
  }, [startSeconds]);
  return secondsLeft;
}

export function DevGallery() {
  const [difficulty, setDifficulty] = useState<"easy" | "medium" | "hard" | "mixed">("mixed");
  const [seconds, setSeconds] = useState(60);
  const [passLog, setPassLog] = useState<string[]>([]);
  const [sittingOutIds, setSittingOutIds] = useState<string[]>([]);
  const [clock, setClock] = useState(() => startClock(90, Date.now()));
  const [passIndex, setPassIndex] = useState(0);
  const [vote, setVote] = useState("none yet");
  const liveSeconds = useCountdown(12);

  useEffect(() => {
    document.title = "Design system · dev";
  }, []);

  return (
    <main className={styles.page}>
      <div className={styles.intro}>
        <h1>Design system</h1>
        <p>Every component in src/ui. This page exists in dev builds only.</p>
      </div>

      <section className={styles.section}>
        <h2>Colours</h2>
        <div className={styles.grid}>
          {surfaces.map((surface) => {
            const text = textColourOn(surface);
            const ratio = contrastRatio(hexOf(text), hexOf(surface));
            return (
              <StickerCard key={surface} colour={surface} shadow="sm" className={styles.swatch}>
                <span className={styles.swatchName}>{surface}</span>
                <span className={styles.swatchMeta}>{hexOf(surface)}</span>
                <span className={styles.swatchMeta}>
                  {text} text · {ratio.toFixed(2)}:1{surface === "red" ? " · large only" : ""}
                </span>
              </StickerCard>
            );
          })}
        </div>
      </section>

      <section className={styles.section}>
        <h2>Buttons</h2>
        <div className={styles.row}>
          <Button>Primary</Button>
          <Button variant="accent">Accent</Button>
          <Button variant="secondary">Secondary</Button>
          <Button variant="dark">Dark</Button>
          <Button variant="ghost">Ghost</Button>
          <Button variant="dashed" leadingIcon="plus">
            Dashed
          </Button>
          <Button disabled>Disabled</Button>
        </div>
        <div style={{ maxWidth: 390 }}>
          <ButtonLink to="/dev" size="hero" fullWidth trailingIcon="arrowRight">
            Let&apos;s play
          </ButtonLink>
        </div>
        <div className={styles.label}>Icon buttons</div>
        <div className={styles.row}>
          {iconNames.map((name) => (
            <div key={name} className={styles.iconTile}>
              <IconButton icon={name} label={name} />
              {name}
            </div>
          ))}
        </div>
      </section>

      <section className={styles.section}>
        <h2>Sticker cards</h2>
        <div className={styles.grid}>
          {shadowSizes.map((shadow) => (
            <StickerCard key={shadow} shadow={shadow}>
              shadow {shadow}
            </StickerCard>
          ))}
          <StickerCard colour="yellow" tiltDegrees={-2}>
            tilted −2°
          </StickerCard>
          <StickerCard colour="ink" shadowColour="red" shadow="lg" hero>
            hero, red shadow
          </StickerCard>
          <StickerCard dashed>dashed</StickerCard>
          <StickerCard colour="violet" tiltDegrees={3}>
            <Crown /> violet
          </StickerCard>
        </div>
      </section>

      <section className={styles.section}>
        <h2>Chips and badges</h2>
        <div className={styles.row}>
          <Chip selected>Saturday Squad</Chip>
          <Chip>Family</Chip>
          <Chip dashed aria-label="New crew">
            <Icon name="plus" size={18} />
          </Chip>
        </div>
        <div className={styles.label}>Difficulty (arrow keys move the selection)</div>
        <ChipGroup
          label="Difficulty"
          value={difficulty}
          onChange={setDifficulty}
          options={[
            { value: "easy", label: "Easy" },
            { value: "medium", label: "Medium" },
            { value: "hard", label: "Hard" },
            { value: "mixed", label: "Mixed" },
          ]}
        />
        <div className={styles.label}>Timer</div>
        <ChipGroup
          label="Timer"
          value={seconds}
          onChange={setSeconds}
          options={[30, 60, 90, 120].map((value) => ({ value, label: `${value}s` }))}
        />
        <div className={styles.row}>
          <Badge colour="yellow">Perfect for 7</Badge>
          <Badge>Soon</Badge>
          <Badge colour="teal">Live</Badge>
          <Badge colour="violet">New</Badge>
        </div>
      </section>

      <section className={styles.section}>
        <h2>Avatars</h2>
        <div className={styles.row}>
          {samplePeople.slice(0, 4).map((person) => (
            <Avatar key={person.id} name={person.name} colour={person.colour} />
          ))}
          {samplePeople.slice(0, 4).map((person) => (
            <Avatar key={`${person.id}-lg`} name={person.name} colour="paper" size="lg" />
          ))}
        </div>
        <div className={styles.row}>
          <AvatarStack people={samplePeople} />
          <AvatarStack people={samplePeople.slice(0, 2)} />
        </div>
      </section>

      <section className={styles.section}>
        <h2>Timer</h2>
        <div className={styles.row}>
          <Timer secondsLeft={42} />
          <Timer secondsLeft={120} />
          <Timer secondsLeft={4} />
          <Timer secondsLeft={liveSeconds} />
        </div>
      </section>

      <section className={styles.section}>
        <h2>Pass screen</h2>
        <div className={styles.phoneFrame}>
          <PassScreen
            className={styles.passScreen}
            playerName="Meera"
            gameName="Mafia"
            progressLabel="4 of 7 seen"
            onReveal={() => {
              setPassLog((log) => [...log, "revealed"]);
            }}
            onDone={() => {
              setPassLog((log) => [...log, "done"]);
            }}
          >
            <span className={styles.label}>Your role</span>
            <span className={styles.secretRole}>Doctor</span>
          </PassScreen>
        </div>
        <div className={styles.log}>Events: {passLog.length ? passLog.join(", ") : "none yet"}</div>
      </section>

      <section className={styles.section}>
        <h2>Who&apos;s playing</h2>
        <div style={{ maxWidth: 390 }}>
          <PlayerPicker
            players={samplePeople}
            sittingOutIds={sittingOutIds}
            problem={seatingProblem(games.mafia, samplePeople.length - sittingOutIds.length)}
            onToggle={(playerId) => {
              setSittingOutIds((ids) => toggleSittingOut(ids, playerId));
            }}
          />
        </div>
      </section>

      <section className={styles.section}>
        <h2>Discussion timer</h2>
        <div style={{ maxWidth: 390 }}>
          <DiscussionTimer clock={clock} onChange={setClock} />
        </div>
      </section>

      <section className={styles.section}>
        <h2>Vote picker</h2>
        {(["violet", "ink"] as const).map((surface) => (
          <StickerCard key={surface} colour={surface} style={{ maxWidth: 390 }}>
            <VotePicker
              candidates={samplePeople}
              noneLabel="No one leaves"
              confirmLabel={(name) => `Vote out ${name}`}
              onConfirm={(playerId) => {
                setVote(playerId ?? "nobody");
              }}
            />
          </StickerCard>
        ))}
        <div className={styles.log}>Vote: {vote}</div>
      </section>

      <section className={styles.section}>
        <h2>Pass round</h2>
        <div className={styles.phoneFrame}>
          <PassRound
            players={samplePeople}
            index={passIndex}
            gameName="Imposter"
            accent="violet"
            lastDoneLabel="Everyone's ready"
            renderSecret={(player) => <span className={styles.secretRole}>{player.name}&apos;s word</span>}
            onDone={() => {
              setPassIndex((index) => (index + 1) % samplePeople.length);
            }}
          />
        </div>
      </section>
    </main>
  );
}
