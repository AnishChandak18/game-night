# Phase 1 gate: device checklist

The gate from CLAUDE.md: **installs and plays offline on one Android phone and one iPhone.**

**Result: passed on 18 December 2026.** Every item below passed on one Android phone and one iPhone, using the build from commit `959d0d4` served over a Cloudflare quick tunnel.

Everything below was checked in a desktop browser except the items marked **phone only**. A desktop has no motion sensor, cannot be installed the same way, and cannot test iOS permission prompts, so those need a real device.

## Before you start

The phones need the app over **HTTPS**. Service workers, install and motion sensors are all blocked on plain `http://` (only `localhost` is exempt, and a phone can't reach your Mac's localhost). Pick one:

- **Deploy a preview** to Netlify or Cloudflare Pages: build command `npm run build`, output folder `dist`. `public/_redirects` and `public/_headers` are already set up for both.
- **Tunnel your local preview**: run `npm run build && npm run preview`, then expose port 4173 with a tunnel tool such as `cloudflared tunnel --url http://localhost:4173`.

## Android (Chrome)

1. Open the HTTPS link. Home shows an **Install Game Night** card within a few seconds. Tap **Install** and accept.
   - If no card appears, Chrome's menu → **Install app** works too.
2. Open the app from the home screen icon. It opens without the browser bar and the icon is the awning-and-card tile, not a cropped square. **Phone only**
3. Go to Crew, add three players, go back to Home: "3 playing tonight".
4. **Turn on aeroplane mode.** Close the app fully (swipe it away) and reopen it. Home, Crew and Forehead all load, in the right fonts.
5. Start a Forehead round:
   - The screen goes fullscreen and turns to landscape on its own. **Phone only**
   - Hold the phone on your forehead during 3-2-1. Tilt down → "Correct!", green flash, a buzz. Tilt up → "Pass". **Phone only**
   - One nod scores once, not twice. Coming back to upright is needed before the next tilt counts. **Phone only**
   - The screen does not dim during a 60 s round. **Phone only**
   - The last 5 seconds beep; time's up buzzes.
6. On the summary, tap a word to flip it, save. The guesser moves to the next player.
7. Start another round and, mid-round, switch to another app and back, or lock and unlock. The round carries on, or if the page was reloaded, it opens at the summary.
8. Settings → turn Sound and Vibration off. The next round is silent and doesn't buzz.

## iPhone (Safari)

1. Open the HTTPS link in **Safari**. Home shows **Add to your Home Screen** with the Share tip. Follow it: Share → Add to Home Screen.
2. Open the app from the home screen icon. It opens without Safari's bar. **Phone only**
3. Add players, then **turn on aeroplane mode**, close the app and reopen it. Everything loads.
4. Start a Forehead round:
   - Tapping **Start** shows iOS's **motion & orientation** permission prompt. Allow it. **Phone only**
   - Holding the phone upright (portrait) shows "Turn your phone sideways". Turning it removes the prompt. iPhone cannot lock the rotation, so this is expected. **Phone only**
   - Tilt down / tilt up work as on Android. **Phone only**
   - Beeps play (iPhone's silent switch mutes web audio, so flip it off for this check). **Phone only**
   - iPhone doesn't support web vibration; no buzz is expected.
5. Repeat the round once more but tap **Don't Allow** on the motion prompt (to reset: delete the home screen app and add it again). The round falls back to taps, the hints say "Tap bottom · Got it" / "Tap top · Pass", and a line says tilt is off.

## Update flow

After any later deploy, open the installed app on Home: a yellow **New version ready** card appears. Tap **Update**; the app reloads on the new version. It never appears mid-round.

## If something fails

Note the phone model, OS version and browser, what you did and what you saw. Tilt problems: say which way the phone was turned and whether the wrong direction fired, both fired, or neither.
