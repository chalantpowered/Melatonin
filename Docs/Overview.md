# Melatonin launcher

`Launcher.html` is one file. Open it in Chrome (from disk or a web address) and it fetches the signed Melatonin release, saves it on the device, and starts the game.

## How it works

1. Reads `Latest.json` (a signed manifest) from several mirrors and keeps the newest one whose ECDSA P-256 signature checks out against the key in `Config.js`.
2. Downloads the release files in parallel, checks each against its SHA-256, and stores them in IndexedDB. Later runs only fetch what changed and work offline.
3. Rejoins the code (`WebGL.wasm`) and the data (`WebGL.data`) from their 16 MiB parts, then hands them to the Unity WebGL player (`WebGL.loader.js`, `WebGL.framework.js`).

Mirrors are untrusted transports. Only the signature and the hashes are trusted.

## Needs

Chrome or another Chromium browser with WebGL 2, WebAssembly, IndexedDB and Web Crypto. About 1 GB free memory while loading (a 264 MB data file is held in memory once, then handed to the player).

## Log viewer

Press the backtick key, triple tap the bottom left corner, or open the page with `#log` on the end of the address. The same key or taps close it. Failed launches also leave an error code in local storage (`MelatoninErrors`).

## Performance

- `#perf` on the end of the address shows a small readout in the top left corner: frames per second, the slowest frames, main thread stalls over 50 ms in the last 10 seconds, canvas size, memory, and the graphics chip with its texture formats. A line is also written to the log every 10 seconds.
- `#scale=0.75` draws the game at 75 percent of the screen's pixels and stretches it to fit. Any value from 0.25 to 2 works. It is remembered on the device; `#scale=reset` clears it. Reload the page after changing it.
- After the game opens, the launcher stops copying the game's console output (log, info, debug) to the log viewer, unless the address has `#log` or `#perf`. Warnings and errors are still kept.

## Releasing

1. Add `Platform/Releases/YY/M/N/` with the changed files. Large files are cut with `split -b 16777216 -d -a 2 File File` into `File00`, `File01` and so on. Only `.tar`, `.wasm` and `.data` names are joined into groups.
2. Set `Shipped` in `Platform/Zero/Config.js` to the new version.
3. `ZEROKEY=<key file> node Platform/Zero/Publish.js Sign`
4. `node Platform/Zero/Bundle.js`
5. Push to `main`, then `node Platform/Zero/Purge.js` (or purge with curl).

The private key never goes in the repository. A new key is made with `ZEROKEY=<path> node Platform/Zero/Publish.js Keygen`, and its public half goes in `Config.js` as `Source.Key`.
