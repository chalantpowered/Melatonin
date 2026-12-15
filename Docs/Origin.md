# Notice of origin

Melatonin is a rhythm game by Half Asleep, with the web port by Zaddy. All game content, names, logos, music and artwork belong to their owners and are not covered by any licence of this repository.

## Permission

Half Asleep / Zaddy gave written permission by email on 7 July 2025 to use Melatonin for research purposes, including the creation of a Static Build and hosting the public repository, on the condition that the use stays non-commercial and aligned with research and community exploration.

This project is non-commercial. Nothing here is sold, and nothing is redistributed for profit.

## What this repository holds

- `Platform/Releases/` the game's public WebGL build (loader, framework, code and data), cut into files of at most 16 MiB so they can be served from static hosts. The parts rejoin byte for byte into the original files.
- `Platform/Zero/` a launcher that fetches, verifies and starts the build.
- The loader screen uses the game's own wordmark. The Half Asleep company logo is not used.

The build was taken from https://melatonin.zaddy.space/ and its data file was checked against the SHA-256 in that site's `chunks.json` (`79659a18eccc7299ca9953cea617b81bcdb6958ce7957e63d32e1455b318816c`).

The launcher code in `Platform/Zero/` is covered by `LICENSE`.

Redistributed code keeps this notice of origin.
