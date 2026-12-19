# Game Night

Offline-first party game PWA for Indian friend groups and families. One phone, passed around the room, runs the games. No backend, no accounts, no ads during play.

Full PRD: https://claude.ai/artifact/D6rnk5CZeCMmWskopNBU61
Design canvas: https://claude.ai/artifact/8LXzd8JJuhxfL21mNKjVEr (copies of each screen in `design/`)

## Decisions

- Stack: Vite + React + TypeScript, static hosting on Vercel (`vercel.json`), deployed from `main`, HTTPS
- PWA via `vite-plugin-pwa` (Workbox), precache everything; works fully offline after first visit
- Storage: IndexedDB (via `idb`) for crews, stats, custom decks and in-progress games; save after every action
- Launch lineup (v1): Forehead, Mafia, Imposter, Dumb Charades. Antakshari comes later (Phase 4), shown as "Coming after launch" on Home
- Mafia: 6–12 players
- Hinglish: a language toggle in Settings that applies to every deck, not a separate deck
- Usage counts: anonymous, cookie-free Vercel Web Analytics (`core/usageCounts.ts`), page paths only. Never send names, crews, answers or scores; keep the note in Settings true
- App name is still open; use "Game Night" as a working name and keep it in one constant
- Coup is NOT part of this app (licensed game); never add it
- No trademarked names: never "Heads Up", "Spyfall", "Pictionary", "Werewolf"

## Code conventions

- No comments unless the reasoning is non-obvious
- Self-documenting names; no "changes made" comments
- Strict TypeScript; each game is a pure reducer/state machine plus React screens
- Mobile first: design at 390×844; Forehead play is landscape
- Tap targets ≥ 48 px, one primary action per screen, thumb-reachable at the bottom
- Text contrast ≥ 4.5:1 (dark ink on violet, never white on violet)
- Respect `prefers-reduced-motion`

## Structure

```
src/
  core/        players, crews, storage, timer, audio, haptics, wakeLock, share, i18n
  ui/          design-system components (StickerCard, Button, Chip, Avatar, Timer, PassScreen)
  games/
    forehead/  rules.ts, machine.ts, screens/
    mafia/
    imposter/
    charades/
  decks/       JSON per category × difficulty (en + hinglish fields)
  app/         routes, Home, Crew, Settings, Awards
```

## Design system: "desi pop"

Warm paper background, loud colour per game, chunky display type, thick ink outlines, sticker cards with hard offset shadows, slight rotations.

| Token | Value |
| --- | --- |
| paper (background) | #FFF1DC |
| ink (text, borders, shadows) | #1A1023 |
| red (Mafia, primary CTA) | #E8364F |
| yellow (Forehead, highlights) | #FFC23C |
| teal (Dumb Charades, success) | #2BB5A0 |
| violet (Imposter) | #8F6CFF |
| pink (Antakshari, soft accent) | #FF8FA3 |
| muted text on paper | #5A4E63 |
| muted text on ink | #D9CBE0 |
| border | 2.5px solid ink (3px on hero cards) |
| shadow | 3px 3px 0 ink (small), 4–6px (cards), 8px (Forehead word card) |
| radius | 14 buttons/icons, 18–22 cards, 26–28 hero cards, 99 pills |
| display font | Bricolage Grotesque 800, tight tracking (-0.02em) |
| body font | DM Sans 400/500/700 |

Self-host the fonts (no network at runtime). Icons: inline stroke SVGs, 2.2–2.8 stroke, round caps. No emoji in UI.

## Screens to match (see `design/`)

- `Main.dc.html` Home: awning header, crew pill, featured game poster card, 2×2 game grid
- `Crew.dc.html` crew setup: coloured player tiles, crown on champion, "Let's play"
- `ForeheadPlay.dc.html` Forehead in play (landscape): sunburst, tilted word card, timer pill, score sticker
- `MafiaPass.dc.html` pass-the-phone: noir spotlight, sealed envelope, hold-to-open
- `ImposterReveal.dc.html` answers revealed: question card, answer stickers, discussion timer
- `Awards.dc.html` night awards: champion card with crown, award tiles, "Bas ek aur round"

The `.dc.html` files are design references (inline styles), not production code.

## Game rules (summary; PRD has detail)

- **Forehead:** guesser holds phone to forehead; tilt down = correct, tilt up = pass, tap top/bottom half as fallback. Settings: guesser, category, difficulty (easy/medium/hard/mixed), timer 30/60/90/120 s. 3-2-1 countdown, beeps last 5 s, summary where words can be corrected, 1 point each, guesser rotates. No repeats until a deck is used up. iOS needs `DeviceOrientationEvent.requestPermission()` from a tap. Word lists: `legacy/forehead.js` (`DECKS`).
- **Mafia:** app is narrator (SpeechSynthesis). Roles: Mafia, Doctor, Detective, Villagers with a suggested mix by size. Role reveal via pass screen (hold to peek). Night: waking role takes the phone and picks. Day: announcement, discussion timer, tap-to-vote. Win screen reveals all roles.
- **Imposter:** word mode (everyone sees a deck word, imposter sees "You are the Imposter"; one-word clues; vote) and question mode (paired questions; each types an answer privately; reveal all at once, then the real question; discuss; vote). Scoring: imposter uncaught +2; caught → +1 to everyone else; caught imposter guessing the real word/question +1.
- **Dumb Charades:** two teams, actor sees title + word count, Got it / Skip, turn timer, 1 point per title, first to target or most after N rounds.

## Release phases

1. Foundation: PWA shell, offline, install (Android prompt, iOS hint), Home, Crews, Settings, PassScreen, Forehead ported with tilt + saved state. Gate: installs and plays offline on one Android phone and one iPhone.
2. Core games: Mafia, Imposter (both modes, hand-written question pairs). Gate: playtest with two real groups.
3. Full launch lineup: Dumb Charades, rematch, night awards, crew stats, how-to-play cards. Gate: public launch.
4. Growth: Forehead reaction replays, share cards, custom decks + deck links, seasonal decks, Antakshari.
