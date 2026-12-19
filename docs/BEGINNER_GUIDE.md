# Junior Developer Guide

Welcome to Big Bang Chess Revival! This guide is written for someone who is new to programming. You do not need to understand every language at once. Learn one small part, run it, change one thing, and test again.

Our rule is simple: **every important file should have a clear job, and every job should be explainable in plain English.**

## 1. The five language areas

| Technology | Its job in this project | Where to look |
| --- | --- | --- |
| HTML | Describes the page structure: the game area, buttons, labels, and panels. | `index.html` |
| CSS | Controls how the page looks and adapts to phones, tablets, and desktops. | `src/styles.css` |
| JavaScript | Connects browser events to the 3D scene; draws the board and pieces with Three.js; updates the interface. | `src/app.js` |
| Rust | Owns the real chess rules and game state: legal moves, turns, check, checkmate, and stalemate. | `engine/src/lib.rs` |
| Python | Provides optional learning tools, PGN helpers, analysis utilities, and development automation. It is not required to play. | `python/` |
| Rattle | An experimental verification research track for expressing and checking small invariants/contracts. It is not the production game engine. | `verification/rattle/` |

HTML and CSS are separate web technologies rather than general-purpose programming languages, but they are essential parts of the browser application.

## 2. How the pieces communicate

Think of the browser as the game table:

1. **HTML** creates the places where the game appears.
2. **CSS** styles those places.
3. **JavaScript + Three.js** draws the 3D chessboard, pieces, lights, camera, and controls.
4. When a player tries a move, JavaScript asks the **Rust chess engine** whether it is legal.
5. Rust returns the result through **WebAssembly (WASM)**, and JavaScript updates the display.
6. **Python** can help inspect games or automate development tasks outside the live browser game.
7. **Rattle** is used separately to experiment with formal contracts and verification. It does not currently compile to WebAssembly and must not be treated as a required part of browser or Mac builds.

Important: JavaScript should display and coordinate the game, not grow a second competing chess-rules engine. Rust remains the source of truth for legal moves.

## 3. What WebAssembly means

WebAssembly is a compact format that browsers can run. We compile the Rust engine into WebAssembly so browser JavaScript can call it.

- Rust source code lives in `engine/`.
- The generated browser package is written to `pkg/`.
- `pkg/` is generated output. Do not hand-edit it; rebuild it from Rust instead.

The browser needs the generated WASM package to load the Rust engine.

## 4. The comment color guide

We use comment labels to make explanations easy to spot in any editor:

- 🟩 **GREEN — WHAT THIS DOES:** Explain the purpose of a function, block, or important decision in everyday language.
- 🟦 **BLUE — HOW IT CONNECTS:** Explain inputs, outputs, data flow, or which other module calls this code.
- 🟪 **PURPLE — BEGINNER TIP:** Explain a programming idea, a common mistake, or a safe way to experiment.

These are comment conventions, not actual editor syntax colors. Your editor's theme still controls normal code highlighting.

Example:

```rust
// 🟩 GREEN — WHAT THIS DOES:
// Ask the chess library for every legal move in the current position.

// 🟦 BLUE — HOW IT CONNECTS:
// The browser can request this list through the WebAssembly bridge.

// 🟪 PURPLE — BEGINNER TIP:
// A Vec is a growable list. It can hold zero, one, or many moves.
fn example_move_list() {
    // The real implementation belongs in the chess engine.
}
```

Do not add comments that simply repeat the next line. Explain *why* something exists or how a beginner should understand it.

## 5. A good first reading order

1. Open `index.html` and find the element with `id="scene"`.
2. Open `src/styles.css` and find `.scene` to understand the responsive game area.
3. Open `src/app.js` and find `initScene()`, `renderPieces()`, and `renderUI()`.
4. Open `engine/src/lib.rs` and read the legal-move code before the move-application code.
5. Open `python/README.md` to learn how the optional Python tools are launched.
6. Open `verification/rattle/README.md` to understand the separate Rattle experiment.
7. Change one small thing, test it, and only then move to the next thing.

## 6. Build and test by area

### Browser and JavaScript

Run the syntax check:

```sh
node --check src/app.js
```

Serve the project from its root directory (do not open the page directly with a `file://` URL):

```sh
python3 -m http.server 8000
```

Then open `http://localhost:8000` in your browser. The current Three.js import map loads Three.js from a CDN, so the first 3D launch requires an internet connection.

### Rust chess engine

Run the unit tests:

```sh
cargo test --manifest-path engine/Cargo.toml
```

To rebuild the browser WebAssembly package:

```sh
rustup target add wasm32-unknown-unknown
cargo install wasm-pack
cd engine
wasm-pack build --target web --out-dir ../pkg --release
```

### Python helpers

Python is optional. Follow `python/README.md` and use the supplied setup/launch scripts. The helper tools use their own virtual environment so they do not need to replace or modify your system Python.

### Rattle research

Read `verification/rattle/README.md` before trying to build it. Rattle is an experimental language/toolchain with a limited target and incomplete ecosystem. The current project uses it only as a separate research experiment for supported x86-64 Linux environments. It is **not** a dependency of the browser, macOS app, or normal Linux game build. A sample contract or test is not automatically a formal proof; only describe a property as proven when the supported toolchain has actually checked it and the result is documented.

## 7. Build targets and optional components

- **Browser:** HTML, CSS, JavaScript, Rust compiled to WebAssembly.
- **macOS app:** Tauri desktop wrapper and the shared frontend; Intel and Apple Silicon are separate build targets.
- **Linux app:** a separate desktop build target. Keep experimental Rattle checks isolated so a Rattle toolchain limitation cannot break the normal game build.
- **Python tools:** optional developer/player utilities; not needed to launch the game.
- **Blender assets:** editable source workflow in `blender/`; the current browser renderer still uses procedural Three.js meshes until the exported models are reviewed and integrated.

A build target should only claim support after its workflow succeeds. Automated checks are useful, but they do not replace testing on actual hardware.

## 8. Beginner-friendly contribution habits

- Give each function one clear job.
- Use names that explain what a variable or function represents.
- Keep files focused instead of putting everything in one huge file.
- Explain non-obvious decisions with green, blue, or purple comment labels.
- Add or update a test when changing chess rules.
- Do not hand-edit generated files in `pkg/`.
- Keep Rattle experiments separate from production code until its capabilities and build results justify a change.
- Test narrow mobile layouts as well as desktop browsers.
- Never claim a build, device test, or formal proof passed unless it was actually run and checked.

## 9. A safe way to learn

Try this loop:

1. Pick one small task, such as changing a button label or adjusting a board color.
2. Find the file responsible for that task.
3. Read the nearby comments before editing.
4. Make one change.
5. Run the relevant check or open the game to test it.
6. If something breaks, undo only that change and inspect the error before trying again.

You are not expected to memorize five technologies. Learn what each part is responsible for, and follow the connections one step at a time.
