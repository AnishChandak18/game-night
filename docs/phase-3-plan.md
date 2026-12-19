# Phase 3 plan: full launch lineup

Goal (from CLAUDE.md): Dumb Charades, rematch, night awards, crew stats and how-to-play cards. Gate: public launch.

Five steps, one commit each, on a `phase-3/launch-lineup` branch. The round history comes first because awards and crew stats are both worked out from it, and every night played without it is lost to them.

The Phase 2 gate (phone checks and two group playtests) is still open. It doesn't block building, but it must pass before launch. The playtests can use the live app while this is built on its branch.

## Step 1. Round history and rematch

**Round history:** today the app keeps only running totals per player, with no dates and no detail. That isn't enough for "9 in 60 s" or "never caught".

- A new `rounds` store in IndexedDB (database version 2): one record per finished round with the crew, game, time, players, points and a few facts for that game.
- Facts kept:
  - **Forehead:** guesser, correct words, round length.
  - **Imposter:** who it was, whether they were caught.
  - **Mafia:** roles, winning side, who left first and when, and the Detective's correct checks. The last one needs the game to remember each night's checks, which it doesn't today.
  - **Dumb Charades:** teams, scores, and titles guessed per actor.
- One `recordGame` call replaces the per-player `recordRound`, so a round's points and its history are saved together or not at all.
- Existing crews, points and crowns carry over. Rounds played before this update have no history, so they count in all-time points but never in awards.
- Deleting a crew, or "Reset all data", deletes its history too. Removing a player takes them out of awards and stats.

**A night:** rounds by the same crew with less than 6 hours between one and the next. Nobody has to start or end it, and playing past midnight stays one night.

**Rematch:** Mafia and Imposter already have it. Forehead goes back to setup after every round, so its summary gains "Save and pass to Kabir", which goes straight to the next guesser with the same settings.

**Tests:** upgrading a version 1 database without losing anything, each game's record, saving once only, night boundaries, deletion, and Forehead's rematch.

## Fixes before step 2

A test pass over the live version found six problems worth fixing before adding a game:

- **Forehead** waits for the phone to be sideways before counting down, and can be played upright when it won't turn.
- **Double taps** no longer press the next screen's button: taps are ignored for half a second after a screen changes. Voting can go back to the discussion with the time that was left.
- **Someone leaving** is an option under the cross. Mafia carries on the same day's discussion without them, and Imposter deals again. Removing a player from the crew warns first if it would end a game.
- **Each crew** keeps its own unfinished games and used words, and words no longer come back when the difficulty changes.
- **Mafia** suggests 1 Mafia for 6 to 9 players and 2 for 10 to 12. This replaces the table in the Phase 2 plan. Check it at the playtests.
- **Blocked storage** no longer leaves games blank.

## Step 2. Dumb Charades

**Setup:** two teams, category (Bollywood first, then Food and People), difficulty, turn length (1, 2 or 3 minutes; default 2), and how it ends: 3 or 5 turns per team, or first to 10 points. Default: 3 turns each.

- The app splits the players at random. Tap a player to move them across, or shuffle again. Each team needs at least 2, and uneven teams are fine.

**Turn:**
1. "Hand the phone to Riya", then hold to see the title and its word count, as in the other games.
2. The timer starts when the actor taps Start acting.
3. While they act, the screen shows only the timer, score and word count, so the phone can sit in plain sight. Holding a button shows the title again.
4. **Got it** scores 1 point, **Skip** scores nothing, and both bring up the next title, hidden until held.
5. When time runs out, a summary lists the titles, and any can be corrected, as in Forehead.

- Teams alternate, and actors rotate within each team.
- First to 10 still lets the second team finish the round, so both have had the same number of turns.
- A level score at the end is a draw.
- Titles don't repeat until the pool is used up. The used list is kept separately from Forehead's.
- A reload during a turn pauses it with the title hidden.

**Tests:** team splitting, both endings, draws, actor rotation, no repeats, corrections, and resuming mid-turn without showing the title.

**Added while building:**
- Each winner gets 2 crew points. A draw gives everyone 1.
- The clock can be paused, and **Someone's leaving** works while that team still has two players left.
- A rematch keeps the teams, and the other team starts.

## Step 3. How-to-play cards

- Three short cards per game: the aim, what happens in a round, and how you score. Each has one small drawing in the app's style.
- They open by themselves the first time a game is opened, and from a **?** button on the setup screen after that. **Skip** is always there.
- The **?** is on setup only. Opening rules mid-round would cover a timer or sit next to a secret.

**Tests:** shown once per game, skip, reopen, keyboard and screen reader use.

**Added while building:** the cards sit over the setup screen, so they open the first time someone reaches a game's setup. **Reset all data** brings them back.

## Step 4. Night awards and crew stats

**Night awards** (`Awards.dc.html`): the night's champion, then up to four award tiles.

| Award | Given for |
| --- | --- |
| Fastest Guesser | Most correct words per minute in one Forehead round |
| Best Bluffer | Got away as the Imposter most often |
| Sharpest Detective | Found the most Mafia |
| First to Go | First to leave a Mafia game, earliest of the night |
| Star Actor | Most titles guessed while acting |
| Great Escape | Won as the last Mafia standing |

- An award appears only when someone earned it. With nothing but Forehead played, the screen shows the champion and one tile. It never fills a gap with something made up.
- At most one award each where possible, so more people get one. Ties name everyone.
- Home shows a **Tonight's awards** card once the crew has played 3 rounds that night.
- Two buttons: **Share** and **Bas ek aur round**, which goes back to Home.
- **Share** makes a picture on the phone and opens the phone's share menu. Where that's missing, it downloads the picture. Names leave the phone only when someone taps Share, and the Settings note will say so.

**Crew stats**, opened from the Crew screen:
- All-time points and the current champion.
- Nights won, and rounds played per game.
- Head-to-head: pick two players to see who finished ahead on the nights they both played.

**Tests:** every award, ties, nights with one game, players since removed, the champion, head-to-head, and share with its fallback.

**Added while building:**
- The awards open once 3 rounds have been played, and a night needs 3 rounds to count in crew stats.
- When more than four awards were earned, the app picks the four that reach the most people.
- Points from before the round history count in the totals, but not in nights, rounds or head-to-head. Crew stats says so.
- The Settings note now mentions the shared picture, and that the counts include city and linking site.

## Step 5. Launch build

- Home: Dumb Charades becomes playable and loses its "Soon" badge.
- Fix what the tester's report (`docs/review/`) shows to be broken. Anything it finds that blocks play is fixed first, whichever step we're on.
- Fix what the two playtests turn up.
- Full rounds of all four games at 390×844, a reload in every phase, an offline check on the production build, and an update from today's live version with saved crews intact.
- `docs/launch-checklist.md`: phone checks for the new screens, plus the things only you can settle before a public launch:
  - the app's final name, with a trademark and domain check
  - the short legal review the PRD recommends
  - hosting, because Vercel's free plan is for non-commercial use only

**Added while building:**
- Home shows **Continue** when the crew has an unfinished Mafia, Imposter or Dumb Charades game.
- At night, every role sees everyone still in the game. A name that isn't allowed is refused when tapped, so the list no longer gives the role away.
- In Imposter's Questions mode, the question is hidden while typing and shown only while held.
- Adding a player during a game says they join from the next one, and a name still in the box is added when **Done** is tapped.
- Mafia waits up to 4 seconds for the phone's voices before saying there are none.
- The playtests haven't happened yet, so nothing from them is in this build.

## Decisions (answered before step 1)

1. **Dumb Charades points:** 2 to each member of the winning team and 1 each for a draw, in line with Mafia.
2. **Sharing the awards picture:** included in step 4. Share cards for single games stay in Phase 4.
3. **Hinglish:** launch without it. The setting stays hidden until the decks and question pairs are translated.

## Not in Phase 3

Antakshari, custom decks and deck links, Forehead replays, seasonal decks, share cards for single games, a double-points final round, achievements, and anything that charges money.
