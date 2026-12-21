# Test tools

Checks used to tune and verify feel and online play. `npm test` (tools/smoke-test.mjs) stays the
quick check for every change; these are for deeper work.

| Script | What it measures | Needs a browser |
| --- | --- | --- |
| `jetpack.mjs` | Lift-off and climb for every hero | No |
| `aim.mjs` | Every gun hits what it is aimed at, from point-blank to far, and the touch aim help lands more thumb-style shots (part of `npm test`) | No |
| `camera.mjs` | Camera jerk, screen shake and zoom changes on a phone screen | Yes |
| `prediction.mjs` + `lagproxy.mjs` | Online stick response and smoothness with added network delay | Yes |
| `ability-online.mjs` | SKILL button online | Yes |
| `load-local.sh` + `load-bots.mjs` | Server CPU and memory with many rooms of players | No |
| `live-check.mjs` | The live site: version, errors, hero size, jetpack, zoom | Yes |
| `live-online.mjs` | A real online match on the live site and server | Yes |
| `integrity.mjs` | Play Integrity verifier on the server, Google mocked (part of `npm test`) | No |
| `integrity-server.mjs` | Play Integrity on a local game server: old clients and browsers join, good app tokens join, failing ones are turned away in enforce mode (needs `cd server && npm install`) | No |

Browser tests use puppeteer-core with an installed Chrome:

    npm i --no-save puppeteer-core
    CHROME="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" node tools/tests/live-check.mjs

Local online setup (three terminals, from the repo root):

    python3 -m http.server 8931
    (cd server && npm install && PORT=8090 MAX_PER_IP=5000 node index.mjs)
    node tools/tests/lagproxy.mjs 8092 8090 75     # 150 ms round trip

Results from December 2026 (3.70 to 3.72):

- Stick to movement online: about 230 ms before prediction, about 50 ms after, also at a 300 ms ping.
- Jetpack: time to rise 100 px went from 0.54 s (Tiger) and 0.91 s (Scorpion, Centaur) to 0.20 to 0.31 s for all heroes.
- Camera: vertical jerk about 60% lower while moving; screen shake jumps about two thirds fewer.
- Server: 10 rooms of 10 players use about 45% of one core.
