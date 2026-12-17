# Phase 1 plan: Foundation

Goal (from CLAUDE.md): a PWA that installs and plays Forehead offline on one Android phone and one iPhone, with Home, Crews, Settings and the PassScreen in place.

Five steps, one commit each, in the order of KICKOFF_PROMPT.md. Before step 1: `git init`, a `.gitignore`, and a first commit of the existing files (CLAUDE.md, design/, legacy/, this plan).

---

## Step 1. Scaffold

**Tooling**
- Vite + React + TypeScript (latest stable), npm.
- `tsconfig` strict, plus `noUncheckedIndexedAccess` and `exactOptionalPropertyTypes`.
- ESLint flat config: `typescript-eslint` (strict, type-checked), `eslint-plugin-react-hooks`, `eslint-plugin-react-refresh`, `eslint-plugin-jsx-a11y`.
- Vitest with jsdom and `@testing-library/react`. `fake-indexeddb` so storage code is testable.
- `vite-plugin-pwa` installed now and configured in step 5.
- `idb` for IndexedDB.
- `react-router` for routes. The static host gets an SPA fallback (`_redirects` for Netlify / Cloudflare Pages), and Workbox gets `navigateFallback`.
- Scripts: `dev`, `build`, `preview`, `lint`, `typecheck`, `test`.

**Fonts**
- `@fontsource-variable/bricolage-grotesque` and `@fontsource/dm-sans` (400/500/700). Vite bundles the woff2 files, so they ship with the app and get precached. Latin subset only, to keep the precache small.

**Skeleton**
- The folder layout from CLAUDE.md: `src/core`, `src/ui`, `src/games/forehead`, `src/decks`, `src/app`.
- `src/core/appInfo.ts` holds `APP_NAME = "Game Night"` (the single source for the name).
- `src/ui/tokens.css` holds the colours, borders, shadows, radii and fonts from the token table as CSS custom properties. Global reset, paper background, and a `prefers-reduced-motion` block that switches off rotations and transitions.

**Done when:** `npm run build`, `lint`, `typecheck` and `test` all pass on an empty app that shows the paper background in both fonts.

---

## Step 2. Design system and `/dev`

Components in `src/ui`, with styles in CSS modules that use the tokens. No CSS-in-JS.

| Component | Notes |
| --- | --- |
| `Button` | variants: primary (red), secondary (white), ghost, dashed. Sizes keep a 48 px minimum height; the hero CTA is 60–64 px. Optional trailing icon. |
| `IconButton` | 48×48 square, radius 14, small shadow. Requires `aria-label`. |
| `StickerCard` | colour, shadow size (sm/md/lg/xl), radius (card/hero), optional rotation in degrees, dashed variant |
| `Chip` | pill for crew tabs, segmented choices (`ChipGroup` with radio semantics), and badges ("Soon", "Perfect for 7") |
| `Avatar` | initials in a circle, player colour, sizes 34 / 52, overlapping stack with a "+N" overflow |
| `Timer` | pill showing m:ss with tabular numbers and a stopwatch icon. Turns red in the last 5 s; the pulse is skipped under reduced motion. Display only: the countdown logic lives in `core/timer`. |
| `PassScreen` | noir spotlight, "Pass the phone to {name}", sealed envelope, "Hold to open" button (pointer down/up, plus keyboard Space). Takes a theme colour so later games can reuse it. |
| `Icon` set | inline stroke SVGs (settings, back, close, arrow, plus, crown, eye, stopwatch, tilt up/down, music note), stroke 2.2–2.8, round caps |

Contrast: I'll check each colour pairing in a unit test with a small WCAG contrast helper. One known issue is white text on red (#E8364F), which is about 4.2:1. That passes only for large bold text (the 20 px / 800 CTAs in the designs), so body-size text on red will use ink instead.

`/dev` route: every component in every variant on one scrolling page, plus a token swatch grid. It ships in the dev build only (the route is lazy-loaded behind `import.meta.env.DEV`).

**Tests:** PassScreen hold/release behaviour, ChipGroup keyboard selection, contrast checks.

---

## Step 3. Home and Crew setup

**Storage** (`src/core/storage.ts`)
- One IndexedDB database with stores `crews`, `settings`, `games`, `meta`. Opened through `idb`, with a version-numbered `upgrade` so later phases can add stores without losing data.
- Small typed functions (`getCrews`, `saveCrew`, `deleteCrew`, `getActiveCrewId`, …) and a React hook (`useCrews`) that loads once and saves after every change.
- `navigator.storage.persist()` is requested on first save, so the browser is less likely to evict the data.

**Model** (`src/core/players.ts`, `crews.ts`)
- `Player { id, name, colour }`. Colours rotate yellow → teal → violet → pink, as in the design.
- `Crew { id, name, playerIds/players, createdAt }`, plus an active crew.
- Champion (crown) = the player with the most all-time points across games, read from stats. In Phase 1 only Forehead writes stats.
- First run seeds no fake players. Home shows "Add your crew" in place of the crew pill until a crew exists.

**Home** (`Main.dc.html`)
- Awning header SVG, "{weekday} · {crew name}" eyebrow, "Game / Night" title, settings button.
- Crew pill: stacked avatars, "N playing tonight", Edit → Crew.
- Featured poster card: Mafia as drawn, disabled, with a "Coming soon" badge (decision 1).
- 2×2 grid: Forehead (live), Imposter and Dumb Charades (Phase 2/3), and the dashed Antakshari "Soon" tile.

**Crew setup** (`Crew.dc.html`)
- Back button, "Who's in?", crew tabs plus "+ New crew", a 3-column grid of coloured player tiles with the crown, and a dashed "Add" tile.
- Tap a tile to open a bottom sheet with rename and remove (remove asks to confirm). Names are trimmed, 1–20 characters, and must be unique in the crew (case-insensitive), as in the legacy code.
- "Let's play" is the single primary action at the bottom and returns to Home.

**Settings** (minimal, since Phase 1 lists it)
- Sound on/off, vibration on/off, and "Reset all data" with a confirm.

**Tests:** storage functions against `fake-indexeddb` (create, rename, remove, switch crew, data survives a reopen) and the name rules.

---

## Step 4. Forehead

**Decks** (`src/decks/`)
- A one-off script converts `legacy/forehead.js` `DECKS` into `bollywood.json`, `food.json` and `people.json`. Each word becomes `{ "en": "Sholay", "hi": null }`, grouped by difficulty, so Hinglish can be filled in later without a format change. The language toggle stays hidden until then (decision 2).
- The legacy emoji icons are dropped (no emoji in UI) and replaced by stroke SVG icons per category.
- A test checks every deck for an id, a label, non-empty lists, and no duplicate words within a deck.

**Logic** (`src/games/forehead/`)
- `rules.ts`: the constants (difficulties, timer options 30/60/90/120, debounce 450 ms, flash 550 ms) and the word pool and no-repeat rules.
- `machine.ts`: a pure reducer.
  - Phases: `setup → ready → countdown(3,2,1) → play → timeUp → summary → setup`.
  - Actions: `configure`, `start`, `countdownTick`, `answer(correct|pass, at)`, `tick(now)`, `endEarly`, `toggleResult(index)`, `saveRound`, `discardRound`.
  - Time and randomness come in as action payloads or an injected seed, so the reducer is deterministic and fully testable.
  - The no-repeat bookkeeping (`used` per category × difficulty, reset when the pool runs out) is ported from the legacy code.
- The whole game state is saved to the `games` store after every action, so a page reload mid-round resumes. During `play`, a reload resumes at summary with the words so far, because the clock can't be trusted across a reload.
- Scores go to per-crew stats, which feed the champion crown. Rotation moves to the next guesser after a save.

**Device glue** (`src/core/`)
- `wakeLock.ts`, `haptics.ts` (vibrate), `audio.ts` (Web Audio beeps, ported from the legacy tones; respects the sound setting), and `fullscreen` plus `screen.orientation.lock('landscape')` where supported.
- `tilt.ts`:
  - iOS: `DeviceOrientationEvent.requestPermission()` is called from the Start tap.
  - The neutral angle is calibrated during the 3-2-1 countdown.
  - In landscape, the reading uses `gamma` and the sign is flipped for `landscape-secondary`.
  - It fires at about ±35° from neutral and re-arms only after returning within ±15°. That hysteresis means one nod counts once.
  - Permission denied or no sensor falls back to taps only, with a one-line notice.

**Screens**
- Setup: guesser, category, difficulty, timer (ChipGroups), and "Start round for {name}".
- Ready: a pass screen with how-to-hold steps; Start asks for permissions and goes fullscreen.
- Play (`ForeheadPlay.dc.html`): sunburst, tilted word card, timer pill, "Got" score sticker, and the two tilt hint pills. Tapping the bottom half = got it and the top half = pass, matching the tilt direction (decision 4). Flash states for correct and pass.
- iPhone can't lock orientation, so a "Turn your phone sideways" overlay shows while it is in portrait.
- Summary: big score, words as toggleable stickers to fix mistakes, then "Save score" (primary) or "Discard round".

**Tests:** the reducer (every phase transition, debounce, timer expiry, no-repeat and pool reset, correction toggles, score and rotation on save) and tilt threshold/hysteresis as a pure function.

---

## Step 5. Install and offline

- `vite-plugin-pwa` with `registerType: 'prompt'`.
  - Precache all built assets (JS, CSS, fonts, deck JSON, icons) with `navigateFallback: '/index.html'`.
  - When an update is waiting, a "New version ready" chip offers a reload. It never reloads mid-game.
- Manifest:
  - name from `APP_NAME`, `display: standalone`, `orientation: any` (Forehead needs landscape)
  - theme colour red #E8364F, background colour paper #FFF1DC
  - categories: games
- Icons: one source SVG (a sticker-style mark in the design language), generated into 192, 512, maskable 512, an Apple touch icon (180) and a favicon with `@vite-pwa/assets-generator`. The mark has no letters (decision 3).
- Install UI:
  - Android/Chrome: capture `beforeinstallprompt` and show an "Install Game Night" card on Home. It's dismissible, and dismissal is remembered.
  - iOS Safari (not already standalone): a one-time hint, "Tap Share, then Add to Home Screen", with the share icon.
- Netlify/Cloudflare `_headers`: the service worker is never cached, and hashed assets are cached immutably.

**Verify:**
- `npm run build && npm run preview`, then in the in-app browser check the manifest, the service worker and precache, then go offline and reload.
- A Lighthouse PWA/a11y pass.
- The real Phase 1 gate (install and play offline on one Android phone and one iPhone) needs your devices. I'll give you a short checklist. Hosting over HTTPS for that test (a Netlify or Cloudflare deploy, or a tunnel to `preview`) is your call; I won't deploy anything without asking.

---

## Decisions (answered before step 1)

1. **Home's featured card:** Mafia, as in the design, shown disabled with a "Coming soon" badge until Phase 2.
2. **Hinglish:** the deck format keeps the `hi` field, but the Settings toggle stays hidden until there are translations.
3. **App icon:** a mark with no letters (from the awning or game-tile motif), so it survives the rename.
4. **Tap zones:** they match the tilt, so bottom half = Got it and top half = Pass. The hint pills say the same.

## Not in Phase 1

Mafia, Imposter, Dumb Charades, awards, crew stats screens beyond the crown, share cards, custom decks, deploy.
