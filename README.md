# Big Bang Chess Revival

A community-built tribute to the spirit of classic Macintosh chess games, with a focus on a playable chess experience and a separate historical-preservation area.

## 🎮 Play the browser game

**[▶ Play Big Bang Chess Revival](https://wonka15.github.io/Big-Bang-Chess-Revival/)** — Open the live game in your web browser. No download or installation required.

## Project goals
- Build a polished, browser-playable chess game with a warm retro-Mac personality.
- Give the Sun and Moon sides distinct visual identities.
- Use Rust for the chess rules engine, compiled to WebAssembly for the browser.
- Explore Anthropic Rattle as a separate formal-verification research track.
- Document the original game's history and preservation research separately from the new implementation.
- Use original code and newly created artwork/audio. Do not redistribute original commercial game files or assets without permission.

## Engine architecture

The project now has three distinct layers:

- **Rust engine** — `engine/` owns the board state, legal move generation, move application, check, checkmate, and stalemate detection. It uses the Rust `chess` crate.
- **WebAssembly bridge** — `wasm-bindgen` exposes the Rust engine to the browser. GitHub Actions builds the WebAssembly package into `pkg/` before deploying Pages.
- **JavaScript interface** — `src/app.js` renders the Sun-vs-Moon board and sends player moves to the Rust engine. JavaScript no longer decides whether a move is legal.

### Build locally

You need Rust and wasm-pack:

```sh
rustup target add wasm32-unknown-unknown
cargo install wasm-pack
cd engine
wasm-pack build --target web --out-dir ../pkg --release
```

Then serve the repository root with a local web server (ES modules and WebAssembly should not be opened directly through a `file://` URL). For example:

```sh
python3 -m http.server 8000
```

Open `http://localhost:8000`.

### Current engine scope

The Rust engine enforces legal chess moves and handles check, checkmate, and stalemate. Sun (White) can play against the built-in Moon (Black) computer opponent, which replies automatically with a lightweight material-search strategy. The move journal currently displays coordinate notation, and pawn promotion defaults to a queen. Draw claims, repetition tracking, the 50-move rule, and a promotion chooser are follow-up work.

## Native macOS app

The project includes a Tauri 2 desktop-app shell in `src-tauri/`. It packages the same interface and Rust/WebAssembly chess engine as a native macOS application.

### Downloadable Mac installers

The release workflow builds two separate disk images:

- **Intel Mac:** `x86_64-apple-darwin`
- **Apple Silicon Mac:** `aarch64-apple-darwin`

To create a public release with both DMGs, push a version tag such as:

```sh
git tag v0.1.0
git push origin v0.1.0
```

GitHub Actions builds each architecture on a matching macOS runner, then attaches both DMG files to the GitHub Release. The workflow can also be run manually from the Actions tab to test builds; manual runs upload temporary workflow artifacts rather than publishing a release.

The initial builds are unsigned and not notarized. macOS may warn when opening them. A Developer ID certificate and Apple notarization credentials are required for a smoother Gatekeeper experience. See [the desktop build notes](src-tauri/README.md).

## Plug-and-play Python tools

Python is an optional helper toolkit for chess-game analysis, PGN handling, testing, and research. It does not replace the Rust engine and is not required to play the game or run the Mac app.

For the beginner-friendly macOS setup, open the `python/` folder and double-click `setup.command` once. After setup finishes, double-click `demo.command` to run a sample PGN legality check. The setup creates a local `.venv` and installs the packages listed in `python/requirements.txt`; it does not modify your system Python. See [the Python quick-start guide](python/README.md).

## Rattle verification research

See [verification/rattle/README.md](verification/rattle/README.md). Rattle is being investigated for small rule invariants and formal contracts, not shipped as part of the browser engine.

Important limitation: Anthropic's Rattle research preview currently targets x86-64 Linux, has an incomplete standard library, and is not security audited. It does not currently target WebAssembly. The initial Rattle Rust-dialect coordinate example is a starter experiment, **not a completed formal proof**. We will not claim that the deployed Rust/WASM engine is verified by Rattle.

## Historical background: Big Bang Chess

The original **Big Bang Chess** was released by Freeverse as a standalone Mac game in 2004. Contemporary Mac gaming coverage described the initial release as free to download. Historical chess-software references also list an early **version 1.21** separately from the later commercial product.

The game’s history appears to have developed in stages:

- **May 2004:** Contemporary coverage announced Big Bang Chess as a free Mac download.
- **Later in 2004:** Freeverse released the expanded **Big Bang Board Games** collection as a commercial product. Historical listings put its price at approximately **$24.95**.
- **Later versions:** Big Bang Chess was also offered as part of the commercial Big Bang Board Games product, with expanded features compared with the original standalone release.
- **Current availability:** The original product is no longer readily sold through its former commercial channels. That does not, by itself, mean the software has entered the public domain.

### Was the original game freeware?

The available historical evidence supports describing the early standalone Big Bang Chess release (including references to version 1.21) as **freeware at the time it was offered**. This is distinct from the later Big Bang Board Games collection, which was sold commercially.

However, **freeware does not automatically mean open source, public domain, or freely redistributable**. We have not yet located and verified the original 1.x license/read-me text or an explicit permission from the rights holder allowing mirrors, redistribution, modification, or inclusion of the original application in this repository.

A copyright notice or restrictive license found in the later Big Bang Board Games manual is relevant to that later product, but should not automatically be treated as proof of the exact terms that applied to the original standalone 1.x release. The original release's own documentation still needs to be located and examined.

### Preservation status and handling policy

Until the original 1.x terms are verified:

1. Record the historical release information and identify the exact version being discussed.
2. If an authentic installer is located, preserve its provenance and record its filename, file size, and cryptographic checksum (such as SHA-256).
3. Inspect the original installer’s bundled Read Me, license, and credits before making any redistribution decision.
4. Do not upload or redistribute the original application, installer, artwork, music, or other proprietary assets in this repository without clear permission.
5. Keep preservation research separate from the new implementation.
6. Treat “abandonware” as an informal availability description, not a legal license or permission to redistribute.

**Working conclusion:** Big Bang Chess had a genuine freeware release, but the right to redistribute that release has not been established. This project documents the distinction and aims to recreate the experience using independently written code and newly created assets.

## Beginner-friendly code guide

New developers can start with the [Beginner Developer Guide](docs/BEGINNER_GUIDE.md). Source comments use a simple color-marker convention: green for starting points, blue for reusable building blocks, and purple for beginner tips. Your editor still provides normal syntax highlighting.

## Project map
- `index.html` — game interface
- `src/styles.css` — visual design
- `src/app.js` — optimized 3D board rendering and browser interaction
- `blender/` — editable Blender source generator for the low-poly Sun/Moon chess-piece set
- `engine/` — Rust chess engine and WebAssembly bindings
- `verification/rattle/` — Rattle verification experiment
- `python/` — optional plug-and-play Python tools and one-click macOS launchers
- `docs/` — research and preservation notes
- `archive/` — notes about lawful preservation of original materials
- `pkg/` — generated WebAssembly package (created during deployment)

## Status
The browser now delegates chess rules to a Rust/WebAssembly engine. The Rattle track is an early verification experiment; its contracts and proofs still need to be developed and checked on the supported Linux toolchain.


## 3D cosmic chess experience

The browser and Tauri desktop shell share the same Three.js 3D scene in `src/app.js`. The board uses procedural 3D chess-piece geometry, Sun/Moon materials and lighting, a starfield, touch-friendly ray picking, and orbit/zoom camera controls. The Rust/WebAssembly chess engine remains responsible for legal move generation and game status.

- Browser and desktop use the same `index.html`, `src/styles.css`, and `src/app.js`.
- Three.js is currently loaded from jsDelivr through the browser import map, so the first 3D launch requires an internet connection. A future packaging pass can vendor Three.js locally for offline play.
- Pawn promotion currently defaults to a queen.
- Both celestial spotlights remain active at once: warm Sun light falls over White's side and cool Moon light over Black's side.
- The browser includes Eco, Balanced, and Quality render presets, plus independent Starfield and Celestial Glow toggles. Settings are remembered locally when browser storage is available.
- A built-in live Radio Classique player streams classical music. The station's live playlist changes over time; it is not a Debussy-only channel. Use the station link in the game to see its current playlist.
- Online multiplayer, undo, and move-piece animation remain follow-up work.
- The current GitHub Pages and macOS workflows build the same frontend for the browser and Tauri app. A successful workflow run and physical device testing are still required before calling the release verified.


## Blender low-poly piece workshop

The `blender/` folder contains an editable source generator for all six chess silhouettes in both Sun and Moon materials. Run `blender/generate_pieces.py` in Blender 3.6 LTS or newer to create a native `.blend` project and a GLB export. The scene presents the 12 separately named mesh objects in a gallery; each piece is flat-shaded, deliberately low-poly, and built around a base-centered origin. See [the Blender workshop guide](blender/README.md).

The browser renderer has also been tuned for broader hardware support: chessboard squares are instanced, piece geometry/materials are cached and reused, mobile devices use a reduced pixel ratio, realtime shadows are disabled, and the scene renders on demand rather than running an idle animation loop. These are performance-oriented defaults, not a claim of measured FPS on every device.

**Asset integration status:** the Blender generator and GLB export workflow are committed, but the browser still uses its own procedural Three.js meshes. The generated GLB has not yet been reviewed in Blender or wired into the hosted app. This keeps the current playable build independent of an unverified export.
