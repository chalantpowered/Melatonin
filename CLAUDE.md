# Melatonin

Single-file launcher for the Melatonin WebGL build (Half Asleep / Zaddy), run with their written permission (non-commercial, research and community exploration). See `Docs/Origin.md`.

## Layout

- `Platform/Zero/` launcher source: Config, Motion, Errors, Logs, Backend, Runtime, Frontend, Launcher.html, plus the Publish, Bundle and Purge tools.
- `Platform/SDK/` node tests for Backend and Bundle.
- `Platform/Releases/<YY>/<M>/<N>/` one folder per release, changed files only, with a `Signed.json`. Payload names (`WebGL.*`) are fixed by the Unity player and exempt from the PascalCase rule.
- `Platform/Dist/` built launcher, gitignored.
- `Latest.json` signed manifest the launcher fetches. `Launcher.html` at the root is the built launcher.

## Commands

- `node --test Platform/SDK/*.js`
- `ZEROKEY=<key> node Platform/Zero/Publish.js Sign`, then `node Platform/Zero/Bundle.js`.

## Rules

- The private signing key is never committed. It lives outside the repo.
- Mirrors are untrusted; only the signature and SHA-256 hashes are trusted.
- Files are at most 16 MiB (jsDelivr refuses GitHub files over 20 MB). Bump the version on every release.
- The canvas id stays `canvas`. The loader shows the wordmark only (no moon above the name), background `#0E0710` (a very dark tint of the pink), loading bar `#BD6EC0` (track `#1B101E`, 176 px), both corner texts in `#BD6EC0` (left: name and version, right: `Peak Zero`), no console in the UI. Keep the log viewer in `Logs.js`.
- Keep the Half Asleep logo out of the loader; credit lives in `Docs/Origin.md`.
- After each push, purge jsDelivr with curl: `https://purge.jsdelivr.net/gh/chalantpowered/Melatonin@main/<file>` for `Latest.json` and `Launcher.html`.
- Launcher builds are numbered `Launcher` in `Config.js` (shown first in the log). A change that touches only the launcher does not need a new release folder: rebuild with `Bundle.js` and bump `Launcher`.
- Render scale per graphics chip is `Game.Scales` in `Config.js` (Mali-G52 is 0.7). There is no manual override, and no perf readout.
- The cover opens only when the credit screen starts fading in (`Runtime.Credit`, `Game.Credit` in `Config.js`), never at the first Unity frame. See `Docs/Overview.md`.
