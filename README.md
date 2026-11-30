# Scrapyard Skirmish

A 2D jetpack arena shooter that runs in any modern browser. Touch-first on iPhone and Android (landscape), full keyboard and mouse support on desktop. No build step, no dependencies, no external assets: all art is drawn in code and all sound is synthesized at runtime.

## Features

- **Modes:** Quick Play deathmatch vs 3 bots (first to 20 kills or 5 minutes), Team Battle 2 vs 2 (first to 40), Survival (endless bot waves, 3 lives, extra life every 5 waves, best score saved locally)
- **Map:** Outpost (two mirrored bases, central bunker with sniper nest, tunnel underneath)
- **Weapons (8):** Pistol, SMG, Assault, Shotgun, Sniper (scope zoom, 2x headshots), Rocket (splash), Flamer (burn damage), Railgun (piercing hitscan)
- **Two weapon slots** with swap, reload, magazines and reserve ammo; dropped weapons on death; weapon spawns on the map
- **Grenades:** Frag, proximity Mine (sticks to surfaces), Gas (damage cloud)
- **Game speed:** Slow, Normal or Fast (simulation only; respawn and match timers stay in real seconds)
- **Movement:** jetpack with fuel and gimballed thrusters, jump, crouch (smaller hitbox, tighter spread), melee
- **Health:** 300 HP for the player (bots have 100), regeneration after 4 seconds without damage, health packs restore half your health, ammo crates
- **Bots** with three skill levels: target selection, line-of-sight checks, aim error and reaction time, platform-edge navigation, item seeking, grenade use, dodging
- **HUD:** health and fuel bars, grenade selector, timer and score, minimap radar (enemies show when close or firing), kill feed with headshot tags, damage numbers, hit markers, damage direction indicators, multi-kill callouts, scoreboard, end-of-match stats (K/D, accuracy, best streak)
- **Screens:** loading screen, lobby (profile card with level and XP, coins, daily free reward, loadout, mode select), Armory (weapon categories, stat bars, unlock with coins, equip starting weapon), Battle Pass (20 free tiers of coins, soldier colours and weapon unlocks), Profile (rank, level, career stats, soldier colour), Settings
- **Progression:** XP, 16 ranks, coins earned from kills, wins and survival waves; all saved on the device
- **Control settings:** swap the sticks (left joystick for movement or aiming), invert either stick (horizontal, vertical or both), and a layout editor to drag, resize and fade every touch control, with reset, save and cancel
- **PWA:** installable to the home screen, works offline after the first visit

## Controls

**Touch**

| Control | Action |
| --- | --- |
| Left stick | Move. Push up to jetpack, pull down to crouch |
| Right stick | Aim. Push past the inner ring to fire |
| JUMP | Jump; hold in the air for jetpack |
| SWAP / RELOAD / MELEE | As labelled |
| Grenade button | Throw the selected grenade. Tap the grenade bar (top left) to change type |
| ZOOM | Appears when holding the sniper |
| PICK UP | Appears when standing on a weapon |
| Top-centre score panel | Toggle scoreboard |

**Keyboard and mouse**

| Key | Action |
| --- | --- |
| A / D or arrows | Move |
| W, Space or Up | Jump / jetpack |
| S, C or Down | Crouch |
| Mouse | Aim |
| Left click or F | Fire |
| Right click or Z | Sniper zoom |
| Q, mouse wheel, 1 / 2 | Swap weapon |
| R | Reload |
| G | Throw grenade |
| X | Change grenade type |
| V | Melee |
| E | Pick up weapon |
| Tab (hold) | Scoreboard |
| Esc or P | Pause |
| M | Mute |

## Run locally

Any static file server works. ES modules require HTTP, so opening `index.html` directly from disk will not work.

```bash
cd scrapyard-skirmish
npm start            # or: python3 -m http.server 8765
# open http://localhost:8765
```

To test on a phone on the same Wi-Fi, open `http://<your-computer-ip>:8765`. The service worker and "Add to Home Screen" need HTTPS, so use a deployed URL for those.

## Native apps (Android and iPhone)

The same game ships as native apps through [Capacitor](https://capacitorjs.com). The native projects live in `android/` and `ios/`; the web files are copied into `www/` by `npm run build:web` (never edit `www/` directly).

Native extras: fullscreen immersive mode, locked landscape, screen kept awake, haptic feedback on hits, kills and nearby explosions. In a browser these are skipped automatically (`js/native.js`).

### Android

Every push to `main` builds a debug APK in GitHub Actions (`.github/workflows/android.yml`) and publishes it to the `android-latest` release:

**https://github.com/sapan741/scrapyard-skirmish/releases/download/android-latest/scrapyard-skirmish.apk**

Open that link on the phone, allow installs from your browser when Android asks, and install. New builds install over the old one because every build is signed with the same test key (`android/app/debug.keystore`). That key is public and for testing only; Play Store releases need a private upload key kept out of the repository.

Local build (needs Android Studio): `npm install`, then `npm run android` to open the project, or `npm run apk`.

### iPhone

iOS apps can only be built on a Mac with Xcode.

1. Install Xcode from the Mac App Store and open it once to finish setup.
2. In the project folder: `npm install`, then `npm run ios`. Xcode opens the App project.
3. Select the **App** target, open **Signing & Capabilities**, tick **Automatically manage signing**, and choose your Apple ID as **Team** (Xcode, Settings, Accounts to add it). If the bundle identifier is taken, change `com.scrapyardskirmish.game` to something unique.
4. Plug in the iPhone, select it as the run destination, and press **Run**.
5. First time only: on the iPhone open Settings, General, VPN & Device Management, and trust your developer certificate. Also enable Settings, Privacy & Security, Developer Mode if prompted, then restart.

With a free Apple ID the app stays installed for 7 days; press Run again to refresh it. A paid Apple Developer account removes that limit and allows TestFlight and the App Store.

After changing game code, run `npm run sync` before building either app.

## Test

```bash
npm test
```

`tools/smoke-test.mjs` validates both maps (spawns and pickups sit on real surfaces) and simulates full matches of every mode on every map with AI-controlled players, rendering frames against a stub canvas. It fails if anything throws, a soldier ends up inside a wall, state goes non-finite, a match produces no kills, or a long match never reaches its end condition. CI runs it on every push (`.github/workflows/ci.yml`).

## Deploy

The project is a static site; the repository root is the publish directory.

- **Netlify:** connect the repo, leave the build command as is (`netlify.toml` runs the tests) and publish directory `.`.
- **Vercel:** import the repo, framework preset "Other", no build command, output directory `.`. Headers come from `vercel.json`.
- **Cloudflare Pages:** no build command, output directory `/`. Headers come from `_headers`.
- **GitHub Pages:** Settings, Pages, deploy from the default branch, root folder.

All configs set `no-cache` on `index.html` and `sw.js` so players get new releases immediately.

### Releasing an update

1. Bump `VERSION` in `js/config.js`, `version` in `package.json`, and `versionName` in `android/app/build.gradle`.
2. Bump `CACHE` in `sw.js` (for example `scrapyard-v2.0.1`). If you add a new JS file, add it to `ASSETS` there too.
3. Run `npm test`, commit and push.

## Project structure

```
index.html            Page shell, menu, pause and results overlays
css/style.css         UI styles (responsive, safe-area aware)
js/main.js            Bootstrap: canvas sizing, menus, main loop, service worker registration
js/game.js            Match flow, modes, waves, soldier movement, camera
js/combat.js          Weapons, projectiles, explosions, grenades, damage, kills, pickups
js/ai.js              Bot decision making and navigation
js/input.js           Keyboard, mouse and multi-touch controls
js/render.js          World and HUD rendering
js/physics.js         Collision and ray casting
js/fx.js              Particles and screen shake
js/audio.js           Procedural Web Audio sound effects
js/config.js          Tuning: physics, weapons, grenades, bot skill, match rules
js/maps.js            Map geometry, spawns and pickup locations
js/state.js           Shared game state
js/util.js            Helpers and safe localStorage wrapper
js/meta.js            Progression: XP, levels, ranks, coins, unlocks, battle pass, daily reward, career stats
js/ui.js              Menu screens: loading, lobby, armory, battle pass, profile, settings
sw.js                 Offline cache (network first)
js/native.js          Native app hooks (status bar, orientation, haptics)
android/, ios/        Capacitor native projects
assets/               Source images for native icons and splash screens
tools/build-web.mjs   Copies the web game into www/ for native builds
manifest.webmanifest  PWA manifest
icons/                App icons
tools/smoke-test.mjs  Headless simulation test
```

## Tuning

Most balance changes are single numbers in `js/config.js`: weapon damage, fire rate, magazine and reserve, spread, bot aim error and reaction time, match length and kill limits. New maps go in `js/maps.js`; run `npm test` afterwards to validate placements.

## Roadmap ideas

- Online multiplayer (WebSocket server with server-authoritative simulation)
- More maps and a simple map editor
- Settings screen: control size and opacity, aim sensitivity, left-handed layout
- Capture the flag mode
