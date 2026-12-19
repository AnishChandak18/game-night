# Launch checklist

What stands between the Phase 3 build and a public launch. Nothing here is ticked yet.

## Already checked in a desktop browser

In headless Chrome on the production build, with touch input:

- Updating from the live version (`8fa599a`) through the **New version ready** card kept the crew, the points and a half-finished Imposter round.
- Full rounds of all four games at 390×844, reloading at each stage. Forehead's 3-2-1 and "Time's up" moments were not reloaded.
- With the server switched off, every main screen and all four games open, and a Dumb Charades rematch starts.

That can't show how the app behaves on a real phone, or with a real group.

## 1. Phone checks

On one Android phone and one iPhone, with the app installed from the home screen. The phone-only checks in [the Phase 2 guide](phase-2-playtest.md) still need doing as well.

| Check | What should happen |
| --- | --- |
| Open the app that was installed before this update, tap **Update** | It reloads with the crew, crown and points still there |
| Aeroplane mode on, close the app fully, reopen it | Home, all four games, awards and crew stats open |
| Open each game for the first time | Three how-to-play cards. **Skip** closes them and **?** brings them back |
| Forehead on an iPhone with rotation lock on | It asks for the phone sideways, and still lets you play if the screen won't turn |
| Forehead: **Save and pass to** the next player | Tilt works for the next guesser without another permission prompt |
| Dumb Charades: hold to see the title, then let go | The title hides at once, and no text gets selected or copied |
| Dumb Charades: let a turn run out | The screen stays on, the last seconds beep, and the phone buzzes (Android only) |
| Dumb Charades: lock the phone mid-turn, then unlock | The title is never showing when it comes back |
| Imposter, Questions: type an answer with the keyboard open | The question is hidden, and the answer box and **Lock it in** can both be reached |
| Mafia: open setup with sound on | No "no voice" notice flashes up first |
| Mafia: at night, tap a name that isn't allowed | It says why and lets you pick someone else |
| Leave a Mafia, Imposter or Dumb Charades game and go Home | **Continue** appears and returns to the same point |
| Awards: tap **Share** and send the picture on WhatsApp | The picture arrives, with every name readable |
| iPhone: **Share**, then save the picture | It lands in Photos |
| Turn on VoiceOver or TalkBack and play one Imposter round | Each new screen can be found and read without sight |

## 2. Playtests

Two real groups, using [the Phase 2 guide](phase-2-playtest.md). Add to each evening:

- One game of Dumb Charades. Are 2-minute turns right? Are the titles too easy or too hard?
- Say nothing about the rules, and see whether the how-to-play cards are enough.
- Finish on the awards. Does anyone ask for the picture?
- In Mafia, does anyone work out a role from how long the phone is held?

Anything that blocks play or leaks a secret gets fixed before launch.

## 3. Decisions only you can make

- [ ] **Final name.** "Game Night" is a working name. Search the trademark registers where you'll launch, plus the app stores and domains. The name in the app's code lives in `src/core/appInfo.ts`; check the install name and icon too.
- [ ] **Legal review.** The PRD recommends a short one. Cover the final name, film titles and celebrity names in the decks, and the privacy wording in Settings.
- [ ] **Hosting.** Vercel's free plan is for non-commercial use only. Before the app makes any money, move to a paid plan or another host. Changing the web address leaves saved crews behind, because phones store them per address, so settle the address before launch.

## 4. Putting it live

1. Merge `phase-3/launch-lineup` into `main` and push. Vercel deploys every push to `main`.
2. Open the live address and check all four games are on Home.
3. Open the installed app on both phones and tap **Update**.
4. Fill in the result below.

Putting the build live is not the public launch. It can go live first, so the playtests use it, and be announced once sections 1 to 3 are done.

| | Result |
| --- | --- |
| Android phone checks | |
| iPhone checks | |
| Group 1 | |
| Group 2 | |
| Name, legal, hosting | |
| Launch date | |
