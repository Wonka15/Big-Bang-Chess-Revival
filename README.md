# Big Bang Chess Revival

A community-built, retro-Mac-inspired chess game where the Sun and Moon bring a little cosmic personality to the board.

<p align="center">
  <strong><a href="https://wonka15.github.io/Big-Bang-Chess-Revival/">▶ Play the live browser game</a></strong>
  &nbsp;·&nbsp;
  <a href="docs/BEGINNER_GUIDE.md">Beginner guide</a>
  &nbsp;·&nbsp;
  <a href="docs/MULTI_AGENT_DEVELOPMENT.md">AI agent guide</a>
</p>

<p align="center">
  <a href="https://github.com/Wonka15/Big-Bang-Chess-Revival/actions/workflows/deploy-pages.yml"><img src="https://github.com/Wonka15/Big-Bang-Chess-Revival/actions/workflows/deploy-pages.yml/badge.svg" alt="GitHub Pages deployment"></a>
  <a href="https://github.com/Wonka15/Big-Bang-Chess-Revival/actions/workflows/build-macos.yml"><img src="https://github.com/Wonka15/Big-Bang-Chess-Revival/actions/workflows/build-macos.yml/badge.svg" alt="macOS build"></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-blue.svg" alt="MIT license"></a>
</p>

---

## About the project

Big Bang Chess Revival is an independent re-creation inspired by the atmosphere of classic Macintosh chess games. It combines a playable chess experience with a 3D celestial presentation, a Rust-powered rules engine, and a separate historical-preservation research area.

The project is built with original code and newly created assets. It is not an official Freeverse product and does not include the original commercial game's files.

## Features

- **Play as Sun or Moon** — choose your side before starting a match; the built-in computer opponent takes the other side, at Easy, Medium or Hard.
- **Real chess rules** — the Rust engine validates legal moves and reports check, checkmate, and stalemate.
- **Two low-poly armies** — Sun's pieces carry rays and flames, Moon's carry crescents and a star, on classic chess outlines.
- **A living celestial board** — 3D pieces, starfield, celestial glow, and side-aware lighting.
- **Sun and Moon personalities** — contextual status messages and changing reactions as the match develops.
- **A sky that follows the score** — from the first pawn, all match long. When Sun leads, he throws sparks while Moon gets rain and an eclipse. When Moon leads, her halo grows and shooting stars cross the sky.
- **Comfortable camera choices** — Celestial Slide, Gentle Arc, and Fixed Camera options.
- **Performance controls** — Eco, Balanced, and Quality presets, plus separate starfield and glow toggles.
- **Radio panel** — optional classical and jazz streams, with an external bossa nova station link.
- **Mobile-minded controls** — touch input and responsive layout, alongside desktop mouse and keyboard interaction.
- **Optional creative tools** — a Blender source generator for editable low-poly pieces and a beginner-friendly Python workshop.

Features that use external streams or the Three.js CDN require an internet connection.

## Play in a browser

Open the [live game](https://wonka15.github.io/Big-Bang-Chess-Revival/). No installation is needed.

For local development, the browser needs the generated Rust/WebAssembly package. Install Rust, the WebAssembly target, and wasm-pack:

```sh
rustup toolchain install stable
rustup target add wasm32-unknown-unknown
cargo install wasm-pack --locked
```

Build the chess engine from the repository root:

```sh
cd engine
wasm-pack build --target web --out-dir ../pkg --release
cd ..
```

Serve the repository root over HTTP (do not open `index.html` directly with a `file://` URL):

```sh
python3 -m http.server 8000
```

Then visit [http://localhost:8000](http://localhost:8000).

The page loads Three.js from jsDelivr, so the first launch requires an internet connection.

## Build and test

Run the Rust engine tests:

```sh
cargo test --manifest-path engine/Cargo.toml
```

Check the browser JavaScript syntax:

```sh
node --check src/app.js
```

Play the real game in Chrome automatically (after building `pkg/` as below):

```sh
npm install --no-save playwright-core
node tests/browser-check.mjs
```

Build the browser's WebAssembly engine:

```sh
cd engine
wasm-pack build --target web --out-dir ../pkg --release
```

The GitHub Pages workflow runs the JavaScript syntax check, Rust tests, WebAssembly build, and deployment steps on pushes to `main`. See [Deploy site to GitHub Pages](.github/workflows/deploy-pages.yml).

## Native macOS app

The project includes a Tauri 2 desktop wrapper. GitHub Actions is configured to build separate disk images for:

| Mac architecture | Rust target |
| --- | --- |
| Intel | `x86_64-apple-darwin` |
| Apple Silicon | `aarch64-apple-darwin` |

To publish a versioned release, push a version tag:

```sh
git tag v0.1.0
git push origin v0.1.0
```

The macOS workflow builds both architectures and attaches the DMGs to the GitHub Release. A manual workflow run uploads temporary build artifacts instead of publishing a release.

**Release caveat:** the current workflow produces unsigned, non-notarized builds. macOS may show a Gatekeeper warning. See [the desktop build notes](src-tauri/README.md) before building or distributing the app.

## Optional Python workshop

Python is not needed to play the game. The optional tools provide PGN examples, quick chess-rule checks, and a small graphical workshop.

On macOS:

1. Open the `python/` folder in Finder.
2. Double-click `setup.command` once.
3. Double-click `launch.command` to open the graphical workshop, or `demo.command` for the terminal example.

The setup creates a local `.venv`; it does not replace or modify your system Python. Details are in [python/README.md](python/README.md).

## Project architecture

| Area | Responsibility |
| --- | --- |
| `index.html` | Browser page structure and interface elements |
| `src/app.js` | Three.js scene, input handling, UI, and game presentation |
| `src/pieces.js` | The low-poly chess pieces: shapes and colors |
| `engine/src/computer.rs` | How the computer picks its moves |
| `src/styles.css` | Visual styling and responsive layout |
| `engine/` | Rust chess rules and game state |
| `pkg/` | Generated WebAssembly package; rebuild it, do not edit it by hand |
| `src-tauri/` | Tauri 2 desktop application wrapper |
| `python/` | Optional PGN, analysis, and learning tools |
| `blender/` | Editable low-poly chess-piece generator |
| `verification/rattle/` | Experimental formal-verification research |
| `docs/` | Developer, agent, and preservation documentation |
| `archive/` | Preservation notes and provenance guidance |

### How the game works

1. HTML provides the page and interface.
2. CSS styles the game and adapts the layout.
3. JavaScript and Three.js render the board, pieces, lighting, camera, and controls.
4. JavaScript sends move requests to the Rust engine.
5. Rust checks the chess rules and returns the updated position through WebAssembly.

**Rust is the source of truth for chess legality.** The browser interface should not implement a second, competing chess-rules engine.

## Current scope and known limitations

This is an active community project, not a finished commercial chess platform.

- Pawn promotion currently defaults to a queen; there is no promotion chooser yet.
- Draw claims, repetition tracking, and the 50-move rule remain future engine work.
- Online multiplayer and undo are not currently implemented.
- The Blender generator creates editable `.blend` and GLB source assets, but the browser still renders its own procedural Three.js pieces. The generated GLB is not yet integrated into the game.
- Rattle is an experimental research track, not part of the production browser engine and not a completed proof of the deployed Rust/WASM code.
- Responsive and performance-oriented code is included, but performance has not been benchmarked on every supported phone, tablet, or Mac.

## Documentation

- [Brand Identity](docs/BRAND_IDENTITY.md) — logo, palette, and visual direction.\n- [Beginner Developer Guide](docs/BEGINNER_GUIDE.md) — project architecture, language roles, and the green/blue/purple comment convention.
- [Multi-Agent Development Guide](docs/MULTI_AGENT_DEVELOPMENT.md) — how authorized coding agents and LLMs can work with the repository.
- [Python Workshop](python/README.md) — setup and optional tools.
- [Blender Workshop](blender/README.md) — generate and edit the low-poly piece collection.
- [macOS Desktop Build Notes](src-tauri/README.md) — local Tauri build instructions.
- [Rattle Research Notes](verification/rattle/README.md) — experimental verification scope and limitations.
- [Preservation Notes](docs/preservation-notes.md) — historical research and handling policy.

## Contributing

Contributions are welcome. Please read [CONTRIBUTING.md](CONTRIBUTING.md) before opening a pull request. AI coding agents should also read [AGENTS.md](AGENTS.md).

The project prioritizes understandable code, small reviewable changes, tests for behavior changes, and pull requests against `main`.

## Historical preservation and licensing

The original Big Bang Chess was a Freeverse-era Macintosh game. Historical notes in this repository distinguish the early freeware release from later commercial products. Freeware status does not automatically grant permission to redistribute original binaries, artwork, music, or other assets.

This repository's MIT license applies to the original project code and materials covered by that license; it does not grant rights to third-party content or the original commercial game's assets. See [LICENSE](LICENSE), [preservation notes](docs/preservation-notes.md), and [the archive guidance](archive/README.md).

## License

The project code is distributed under the [MIT License](LICENSE), subject to the third-party content and original-game asset caveats above.
