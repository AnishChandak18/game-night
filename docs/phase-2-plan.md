# Phase 2 plan: Mafia and Imposter

Goal (from CLAUDE.md): Mafia, and Imposter in both modes with hand-written question pairs. Gate: a playtest with two real groups.

Four steps, one commit each, on a `phase-2/core-games` branch. Imposter comes before Mafia because it is smaller and proves the shared pieces (passing the phone round, discussion timer, voting) that Mafia then reuses.

## Step 1. Shared pieces

- **Saved games:** move the load, resume and save-after-every-action logic out of `ForeheadGame` into a `useSavedGame` hook. Forehead switches to it with no change in behaviour; its existing tests must still pass.
- **Who's playing:** a picker in game setup, because a crew can be larger or smaller than a game allows. It starts with the whole crew selected, and Start stays disabled with a reason ("Mafia needs 6 to 12 players. You have 4.").
- **Pass round:** steps through the players using the existing `PassScreen`. It resets between players, so one player's secret can't flash up for the next.
- **Discussion timer:** counts down, with pause, add 30 seconds and finish early. Unlike Forehead, it comes back paused after a reload.
- **Vote picker:** large name tiles, one selection, then a confirm button.
- **`/dev`:** gains each new component.

**Tests:** the hook (save, resume, different crew, damaged data), picker limits, pass-round reset, timer pause and resume.

## Step 2. Imposter

**Setup:** players (3 to 10), mode (Words or Questions), discussion time (1, 2 or 3 minutes; default 2), and deck and difficulty for Words.

**Words:** pass round (everyone sees the word, the imposter sees "You are the Imposter") → one-word clues in a shown speaking order → discussion → vote → result.

**Questions:** pass round (each player holds to read their question, then types an answer) → all answers revealed together, then the real question, as in `ImposterReveal.dc.html` → discussion → vote → result.

- The imposter is not told in Questions mode. Their screen looks the same as everyone else's.
- Answers are at most 24 characters, and number questions open the number keypad. A typed answer is hidden before the phone moves on.
- One imposter per round, chosen at random. Words and question pairs don't repeat until the pool is used up.
- **Scoring:** imposter not caught, 2 points to them. Caught, 1 point to everyone else. In Words mode, a caught imposter who then guesses the word gets 1 bonus point.
- **Skip:** any player can skip the question (or word) while the phone is going round. The round restarts from the first player with a new one, and the imposter is picked again, so skipping gives nothing away. Skipped ones count as used.
- The result screen offers "Next round" with the same players and settings.

**Question pairs:** `src/decks/questionPairs.json`, 60 pairs, each with `id`, `kind` (number, place, food, person or thing), `real` and `imposter` (both `{ en, hi }`). Every pair is family-safe, and both questions must draw answers from the same range.

**Tests:** every phase change in both modes, scoring in each outcome, no repeats, skipping, resuming mid-pass onto a sealed screen, and pair checks (unique ids, both sides filled, no duplicates).

## Step 3. Mafia

**Setup:** players (6 to 12), roles, discussion time (2, 3 or 5 minutes; default 3). The suggested mix can be changed, as long as Mafia start in the minority:

| Players | Mafia | Doctor | Detective | Villagers |
| --- | --- | --- | --- | --- |
| 6 | 1 | 1 | 1 | 3 |
| 7–9 | 2 | 1 | 1 | 3–5 |
| 10–12 | 3 | 1 | 1 | 5–7 |

**Role reveal:** `MafiaPass.dc.html`, hold to peek. Mafia members also see their teammates.

**Night:** the phone lies in the middle and everyone closes their eyes. The app calls Mafia, then Doctor, then Detective. Each opens their eyes, picks silently on a dim screen, puts the phone back and closes their eyes.
- The Doctor may protect themself, but not the same person two nights running.
- The Detective sees straight away whether their pick is Mafia.

**Day:** the app announces what happened → discussion → vote. A tie or "No one" means nobody leaves.

**Leaving the game:** the player's role is shown to everyone. Because dead roles are public, the app skips them at night without giving anything away.

**End:** Village wins when no Mafia are left. Mafia win when they equal or outnumber everyone else. The win screen shows every role and offers a rematch.

**Narrator** (`src/core/narrator.ts`): SpeechSynthesis, unlocked from the Start tap because iPhone requires it. It prefers an Indian English voice stored on the phone, so it works offline. Every line also appears on screen. If there is no voice, or sound is off, setup says so and one person reads the lines aloud.

**Reload at night:** the game returns to a neutral "Continue the night" screen. It never reopens on someone's secret.

**Tests:** role mixes for 6 to 12 players, every night outcome (kill, save, repeat-protect rule), both win conditions, ties, skipped dead roles, resume, and narrator fallback.

## Step 4. Home and playtest build

- Home: Mafia and Imposter become playable and lose their "Soon" badges. Mafia stays the featured card.
- Points from both games feed the crew's crown.
- Full rounds in the browser at 390×844, a reload during every phase, and an offline check on the production build.
- `docs/phase-2-playtest.md`: what to run with each group, what to watch for, and phone-only checks (narrator voice in aeroplane mode, volume across a room, typing answers).

## Decisions (answered before step 1)

1. **Question pairs:** Claude writes all 60, with no review round. Instead, players can skip a question while playing.
2. **Imposter's bonus guess:** Words mode only. In Questions mode the real question is shown before the vote, so there is nothing left to guess.
3. **Voting:** open. Everyone points on "three", and one person taps the name with the most votes.
4. **Mafia points:** 2 to each member of the winning side, including those already out.

## Not in Phase 2

Dumb Charades, night awards, crew stats screens and how-to-play cards (Phase 3), the Hinglish toggle, custom question pairs, secret voting, more than one imposter, extra Mafia roles, and a permanent deploy.
