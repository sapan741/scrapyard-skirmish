# Working on Vanveer

Standing context for anyone, human or coding assistant, who changes this repository. Read it
before starting. Keep it current when a decision changes.

## What this is

Vanveer is a jetpack arena shooter for phones (touch-first, landscape) and desktop browsers.
Earlier names: Scrapyard Skirmish (the repository name), Thrust Squad.

- Plain ES modules and Canvas 2D, no framework and no build step for the web version.
- Installable web app (PWA) and Capacitor apps: Android and iOS, app ID `in.vanveer.game`.
- Live at https://vanveer.in. Owner: Sapan Saxena.
- Audience: Indian players. Eight animal heroes (Bear is the default for new players), five
  maps with an Indian traditional feel: Village, Jungle Kingdom, Stepwell, Golden City, Waterfall Caves.
- Event: school reunion on 13 Dec 2026, with the Vanveer Cup leaderboard and a Cup Final where
  the top 8 each play one Quick Play round on stage. Real-phone test on 11 Dec, code freeze on 12 Dec.

## Ground rules

- Commit as the owner, with no other author, co-author or tool name anywhere:
  `git -c user.name="Sapan Saxena" -c user.email="sapan741@users.noreply.github.com" commit ...`
- No assistant or AI names in commit messages, code comments, pull requests, docs or any file.
- No icons or emojis in files, docs or commit messages.
- Push to `main` only after the owner says so. A push deploys the website, the game server and
  the Android build. Run `git fetch` first: more than one session works on this repository.
- Fixes and smoothness come first. Do not add features unless the owner asks for them.
- Original art and sound only. Never use Mini Militia's assets, name or code. No religious
  figures or emblems; map names stay neutral.
- Write player-facing text and commit messages in plain English that says what changed for players.
- Never enter passwords, payment details or ID numbers, or accept terms, on the owner's behalf.

## Releasing a change

1. Bump the version in all four places, or phones keep cached files:
   `package.json`, `js/config.js` (`VERSION`), `sw.js` (`CACHE`), `android/app/build.gradle` (`versionName`).
   New client files also go in the `ASSETS` list in `sw.js`.
2. `npm test` must pass (headless bot matches on every mode and map).
3. Commit, then push only with the owner's OK.
4. Check the live result: the four workflows below, the version at https://vanveer.in/js/config.js,
   and https://scrapyard-skirmish.fly.dev/health.

Workflows on a push to `main`:

| Workflow | What it does |
| --- | --- |
| CI | `npm test` |
| Website | Builds `www/` and publishes it to GitHub Pages (vanveer.in) |
| Game server | Deploys `server/` with the shared `js/` code to Fly.io, app `scrapyard-skirmish`, region `sin`; only when `server/`, `js/`, `Dockerfile` or `fly.toml` change |
| Android APK | Debug APK on the `android-latest` GitHub release |
| Play Store release | Manual, or on a `v*` tag: signed bundle to Play internal testing (see `store/RELEASE-GUIDE.md`) |

Firestore rules (`firestore.rules`) are not deployed by a workflow. They are published by hand in
the Firebase console, project `scrapyard-skirmish`, and must match the file. Test them with
`tools/tests/firestore-rules.mjs`.

Hosting is kept cheap on purpose: Fly.io on the $5 plan with one small VM, Firebase on Blaze with
a 500 rupee budget alert. Do not scale either up without the owner.

## Where things are

| Path | What it holds |
| --- | --- |
| `js/game.js` | Simulation. `stepMovement()` is the movement physics, shared by offline play, the server and online prediction |
| `js/config.js` | Tuning: physics, weapons (zoom levels 1x to 6x), heroes, move types, speeds, version |
| `js/input.js` | Touch sticks and buttons, keyboard and mouse, layout editor hit areas |
| `js/render.js` | Drawing: world, HUD, touch controls, aim guide, camera shake |
| `js/ai.js` | Bots: targets, nav grid, pits, jetpack use |
| `js/net.js` | Online client: snapshots, interpolation, own-hero prediction and reconciliation |
| `js/cloud.js` | Firebase: saves, Cup leaderboard, Cup Final |
| `js/crazygames.js` | CrazyGames SDK, loaded only in the CrazyGames portal build (`tools/build-portal.mjs`) |
| `js/audio.js`, `js/music.js` | Sound effects and music |
| `server/` | WebSocket server; one worker per room runs the shared `js/` simulation at 120 Hz and sends about 24 snapshots a second |
| `admin.html`, `live.html` | Cup admin page; big-screen leaderboard (`live.html?final` shows the Cup Final) |
| `assets/audio/SOURCES.txt` | Where every sound came from and its licence |
| `site/`, `store/` | Privacy and delete-account pages; Play listing, screenshots and release guide |
| `tools/smoke-test.mjs` | The `npm test` simulation |
| `tools/tests/` | Deeper checks (jetpack, camera, online prediction, load, live site); see its README |

## Online play

- The server is authoritative. Other players are drawn about 85 ms in the past and interpolated.
- The phone predicts its own hero with `stepMovement(s, dt, true)` and eases in the server's
  corrections. Each input carries a sequence number; snapshot rows report the last one applied and
  how long ago, plus ability timers, so both sides line up.
- The snapshot row layout is defined in `server/room-worker.mjs` and read in `applySoldier()` in
  `js/net.js`. Add new fields only at the end: older cached clients must keep working.
- Play Integrity (3.76.0): the Android app sends a token on `create` and `join` (`it`), bound to the
  challenge in the server's `hi` (`ic`). The server checks it with Google (`server/integrity.mjs`), in
  log mode by default. Browsers and older apps send none and must never be turned away. See
  `store/PLAY-INTEGRITY.md`.

## Feel decisions (December 2026)

These were tuned and measured; change them only on purpose.

- Normal speed is real time (1.0). Online always runs at 1.0.
- Phones draw heroes 20% larger than before 3.71. Zoom pulls the view out a little and looks
  ahead along the aim; the sniper is 6x and the hero always stays on screen.
- Camera: tight sideways follow, a critically damped spring vertically, smooth shake, and less
  shake from your own gun.
- Jetpack: full thrust in about 60 ms, a kick off the ground on a fresh press. The left stick
  fires it from half way up, within about 60 degrees of straight up.
- Joysticks are 30% smaller than the original size. Holding the aim stick out keeps firing.
- Aim guide: six short dashes ahead of the gun, no ring reticle.
- Touch aim help: an aim within about 4 degrees (single-shot guns) or 2 degrees (automatic guns) of a
  visible enemy is pulled most of the way onto it; flames, melee and arcing shots get none. Shots start
  at the barrel tip, but an enemy closer than the barrel is still hit.
- Adaptive bots (offline): each death of the player makes bots a little easier, each kill a little harder
  (`ADAPT` in `js/config.js`); half the shift carries into the next match.
- Music plays only in the last minute of a match.
- The 24 second Vanveer theme plays from the loading screen into the lobby where audio may start
  without a tap (the Android app); the lobby music follows it. Browsers keep the War Call on the first tap.
