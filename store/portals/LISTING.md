# Vanveer on web game portals

Upload files are built with `node tools/build-portal.mjs`:

- `dist/vanveer-itch-<version>.zip` for itch.io
- `dist/vanveer-crazygames-<version>.zip` for CrazyGames

The CrazyGames build also loads the CrazyGames SDK, used by `js/crazygames.js`:

- loading and gameplay start/stop, and the celebration on a win
- the site's mute setting (it wins over the in-game sound setting while it is on)
- progress copied to the CrazyGames data module, so it follows a logged-in player to other devices
- the player's CrazyGames username as their in-game name
- online rooms reported to CrazyGames (invite button, joinable state), invite links that open
  straight into the room, and instant multiplayer from the Multiplayer page (a new private room)

In the CrazyGames upload form: HTML5, progress saved with the SDK data module, mobile supported
(landscape), online multiplayer with lobby size 2 to 10, and muting through the SDK.

Both ZIPs have `index.html` at the top level. The portal builds hide Google sign-in (portals do not allow outside logins) and skip the offline cache. Progress is saved for the player's browser. Online rooms work on both portals because the game server accepts `*.itch.zone` and `*.crazygames.com`.

Images in this folder:

| File | Use |
| --- | --- |
| `itch-cover-630x500.png` | itch.io cover image |
| `cover-1920x1080.png` | CrazyGames landscape cover; also the itch.io banner or first screenshot |
| `cover-800x1200.png` | CrazyGames portrait cover |
| `cover-800x800.png` | CrazyGames square cover |
| `screenshot-1.png` to `screenshot-4.png` | Gameplay on each map (itch.io screenshots) |
| `video-1920x1080.mp4` | CrazyGames landscape preview video |
| `video-1080x1620.mp4` | CrazyGames portrait preview video |

---

## Shared text

**Title:** Thrust Squad

**Short description (one line):**
Jetpack arena shooter: fly, fight and blast your way to the top of the scoreboard.

**Description:**

Strap on a jetpack and jump into fast 2D arena battles.

Fly over a sandstone fort, down a deep stepwell, through a village and across a rail yard while you fight bots or friends online. Grab guns from the map, from pistols and SMGs to sniper rifles, rocket launchers and flamethrowers, and throw frag grenades, mines and gas. Rockets bounce off nearby walls, explosions throw up dirt and smoke, and every gun has its own zoom.

Features:
- Quick Play waves against bots, from one bot with a pistol up to six
- Online rooms: create a room and share the code with friends
- Five maps with an Indian feel: Village, Jungle Kingdom, Stepwell, Golden City and Waterfall Caves
- A short training course that teaches the controls
- Unlock guns, skins and colours as you level up, plus a daily reward and a battle pass
- Plays on phones (touch sticks) and computers (keyboard and mouse)

Controls (keyboard and mouse):
- A / D move, W or Space jetpack, S crouch
- Mouse aim, click or F fire, right-click or Z zoom
- Q or wheel swap gun, R reload, G grenade, X grenade type, V punch, E pick up
- Tab scoreboard, Esc pause, M mute

Controls (touch):
- Left stick moves; push up to fly, pull down to crouch
- Right stick aims; push past the inner ring to fire
- Buttons for grenade, swap, reload and punch

---

## itch.io

1. Create an account at itch.io, then Dashboard > Create new project.
2. Fill in:
   - Title: Thrust Squad
   - Project URL: thrust-squad (gives thrust-squad.itch.io/... under your username)
   - Short description: the one-line text above
   - Classification: Games
   - Kind of project: HTML
   - Release status: In development (or Released)
   - Pricing: No payments (or "Donate" if you want tips)
3. Uploads: upload `thrust-squad-itch-<version>.zip` and tick "This file will be played in the browser". You can also upload the Android APK as a second file.
4. Embed options:
   - Viewport dimensions: 960 x 540
   - Tick "Mobile friendly", orientation Landscape
   - Tick "Fullscreen button"
   - Tick "Automatically start on page load" is optional; leave "Click to launch in fullscreen" off
5. Details:
   - Description: the shared description above
   - Genre: Shooter
   - Tags: jetpack, shooter, 2d, multiplayer, arena-shooter, action, mobile, bots, cartoon, free
   - App store links: add Google Play later when live
   - Custom noun: game
6. Media: cover image `itch-cover-630x500.png`; screenshots `screenshot-1.png` to `screenshot-4.png`; optional banner `cover-1920x1080.png`.
7. Visibility: Draft first, press "View page" and play a match plus an online room, then set to Public.

---

## CrazyGames (Basic Launch)

1. Create an account at developer.crazygames.com and choose "Submit a game".
2. Game details:
   - Name: Thrust Squad
   - Engine: HTML5 (other / vanilla JS)
   - Upload: `thrust-squad-crazygames-<version>.zip`
   - Orientation: Landscape
   - Platforms: Desktop and Mobile
   - Multiplayer: Yes (online rooms) and single player (bots)
   - Category: Shooting; secondary Action
   - Tags: jetpack, shooter, 2-player online, bots, gun, arena, cartoon
3. Description: use the shared description. CrazyGames shows controls separately, so paste the two control lists into the "Controls" field.
4. Covers: `cover-1920x1080.png` (landscape), `cover-800x1200.png` (portrait), `cover-800x800.png` (square).
5. Videos: `video-1920x1080.mp4` (landscape) and `video-1080x1620.mp4` (portrait). Both are silent, under 20 seconds, and start on the cover image.
6. Use the Preview tool on the portal to play once, including an online room, then submit for QA. Review feedback usually arrives in 1 to 2 days.

Notes for the review:
- No ads, no outside login, no links that leave the game except the privacy policy.
- The CrazyGames SDK is optional for Basic Launch and not integrated yet. If the game is picked for Full Launch, add the SDK (gameplay start and stop events, ads, account integration).
