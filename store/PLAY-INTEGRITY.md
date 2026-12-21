# Play Integrity for online play

From version 3.76.0 the Android app asks Google Play for an integrity token each time it creates
or joins an online room, and the game server asks Google whether the token is genuine. This helps
spot modified copies of the app and rooted or emulated devices in online matches.

How it behaves:

- Browsers (vanveer.in, itch.io, CrazyGames) and the iPhone app send no token and are never turned away.
- Older Android versions (3.75.0 and before) send no token and keep working.
- Any failure on the phone (no Play Store, no network, slow answer) means the app joins without a
  token after at most a few seconds. Any failure on the server (no key, Google down, quota) lets the
  player in.
- The server starts in **log** mode: it records each verdict and lets everyone play. Nobody is
  turned away until you switch to **enforce**.
- One check per room create or join, never during a match. The default quota (10,000 checks a day)
  is far above what the game needs.

What a token must show to pass: it was requested by `in.vanveer.game` for this exact join (request
hash), less than 10 minutes ago; the app is the build Google Play signed (`PLAY_RECOGNIZED`); the
device passes `MEETS_DEVICE_INTEGRITY`; and the app was installed from Google Play (`LICENSED`).

The Google Cloud project used is the Firebase project `scrapyard-skirmish`, project number
`687157857945`. The app has this number built in (`PlayIntegrityPlugin.java`).

## Steps only the account owner can do

### 1. Link the Cloud project in Play Console (one time)
1. Play Console, Vanveer, **Test and release > App integrity** (the **Protect with Play** page links here too).
2. Under **Play Integrity API**, choose **Link a Cloud project** and pick `scrapyard-skirmish`
   (project number 687157857945). If you are asked to accept terms, read them and accept them yourself.

### 2. Turn on the API in Google Cloud (one time)
1. Open https://console.cloud.google.com/apis/library/playintegrity.googleapis.com?project=scrapyard-skirmish
2. Click **Enable**.

### 3. Create the service account the server uses (one time)
1. Open https://console.cloud.google.com/iam-admin/serviceaccounts?project=scrapyard-skirmish
2. **Create service account**, name it `play-integrity-checker`. It needs no roles; skip the roles step.
3. Open it, **Keys > Add key > Create new key > JSON**. A key file downloads. Keep it private and
   never commit it. If key creation is blocked by an organisation policy, the policy
   `iam.disableServiceAccountKeyCreation` has to be relaxed for this project first.

### 4. Give the key to the game server
Setting a Fly secret restarts the server, which drops any match in progress. Do it when nobody is playing.

    fly secrets set PLAY_INTEGRITY_SA_JSON="$(base64 < path/to/key.json | tr -d '\n')" -a scrapyard-skirmish

The server accepts the key as plain JSON or as base64 of it. Then delete the downloaded key file
from your Downloads folder (keep one copy in your password manager if you like).

Check it: https://scrapyard-skirmish.fly.dev/health now shows `"integrity":{"mode":"log",...}`.
`"mode":"off"` means the key is missing or could not be read.

If the game later moves to the India server (`tools/server/droplet-init.sh`), add the same
`PLAY_INTEGRITY_SA_JSON` and `PLAY_INTEGRITY_MODE` to the `vanveer` service's environment there.

### 5. Ship the app
The token is only requested by app builds from 3.76.0 on, and only builds installed from Google Play
pass. Release through the normal Play workflow (see `RELEASE-GUIDE.md`).

## Watching the results (log mode)

- https://scrapyard-skirmish.fly.dev/health shows counts since the last restart: `passed`, `failed`,
  `errors` (Google could not be reached) and `noToken` (browsers and older apps).
- `fly logs -a scrapyard-skirmish | grep play-integrity` shows one line per check, for example
  `play-integrity log pid=12 PQRS fail device,license:UNEVALUATED`.

Common reasons:

| Reason | Meaning |
| --- | --- |
| `hash` | The token was made for another join (replayed or copied) |
| `stale` | The token is older than 10 minutes |
| `app:UNRECOGNIZED_VERSION` | Not the Play-signed build: a modified app, or the debug APK from the GitHub `android-latest` release |
| `device` | Rooted, unlocked, emulated or uncertified device |
| `license:UNLICENSED` | App not installed from Google Play (sideloaded) |
| `invalid-token` | Google could not read the token at all |

## Switching to enforce

Watch log mode for a few days first. If the failures are mostly real cheaters and not ordinary
players on old phones, switch:

    fly secrets set PLAY_INTEGRITY_MODE=enforce -a scrapyard-skirmish

In enforce mode an Android player whose token fails sees "This copy of the game could not be
verified. Please install Vanveer from Google Play to play online." and cannot create or join rooms.
This also blocks the debug APK from GitHub and sideloaded copies. Browsers and players with no
token are still let in.

To go back: `fly secrets set PLAY_INTEGRITY_MODE=log -a scrapyard-skirmish` (or `off` to stop
checking). Each change restarts the server.

Limits worth knowing: as long as browsers may play online, someone determined can still connect
without the app, because the server cannot tell a browser from a hand-made client. Play Integrity
raises the bar for modified APKs on phones; it is not a full anti-cheat on its own.

## Testing with Play Console

1. Install the app from a Play testing track (internal testing is fine) on a real phone.
2. Play Console, **Test and release > App integrity > Play Integrity API > Settings**: under the
   testing section you can make Google return chosen verdicts (for example a failing device verdict)
   for your tester accounts.
3. Create or join an online room, then check `/health` and the `play-integrity` log lines.
4. Locally, `node tools/tests/integrity.mjs` (part of `npm test`) and
   `node tools/tests/integrity-server.mjs` (after `cd server && npm install`) check the server
   side with Google mocked.
