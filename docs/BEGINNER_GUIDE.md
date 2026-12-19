# Beginner Developer Guide

Welcome! This project is split into small jobs so you can learn one layer at a time.

## The color-comment system

- 🟩 GREEN — START HERE: the main idea or place to begin reading.
- 🟦 BLUE — BUILDING BLOCK: reusable code such as scene setup, materials, and helpers.
- 🟪 PURPLE — BEGINNER TIP: a plain-language hint or a useful next thing to inspect.

Your code editor controls syntax highlighting (keywords, strings, functions, and numbers). Comment colors are a separate convention, so they remain understandable in any editor or theme.

## How the game is organized

| Folder or file | What it does |
| --- | --- |
| `index.html` | Page structure and the places where buttons and game text appear. |
| `src/styles.css` | Colors, spacing, layout, and phone/tablet sizing. |
| `src/app.js` | 3D board, pieces, camera, touch input, and sidebar updates. |
| `engine/src/lib.rs` | Actual chess rules: legal moves, turns, check, and game result. |
| `pkg/` | Generated WebAssembly files. Do not hand-edit generated files. |
| `blender/` | Source generator and instructions for editable low-poly chess pieces. |
| `python/` | Optional beginner-friendly chess analysis helpers. |

## A good reading order

1. Open `index.html` and find the element with `id="scene"`.
2. Open `src/styles.css` and find `.scene` to understand its size on mobile.
3. Open `src/app.js` and start with `initScene()`, `renderPieces()`, and `renderUI()`.
4. Open `engine/src/lib.rs` and read `legal_moves_from()` before `make_move()`.
5. Change one small thing, test it, and only then move to the next thing.

## Important rule: don't duplicate chess logic

The Rust engine is the source of truth for legal moves. The browser asks Rust for legal destinations and displays them. If a move rule needs changing, update and test the Rust engine rather than writing a second set of chess rules in JavaScript.

## Quick checks

The GitHub Pages workflow checks JavaScript syntax and runs the Rust unit tests before it builds the WebAssembly engine and publishes the site. A green workflow means those automated checks passed; it does not replace testing on a real Pixel, iPhone, iPad, or Mac.

Local Rust test:

```sh
cargo test --manifest-path engine/Cargo.toml
```

JavaScript syntax check:

```sh
node --check src/app.js
```

## Beginner-friendly contribution habits

- Keep functions focused: one function should have one clear job.
- Prefer descriptive names over clever abbreviations.
- Comment why a non-obvious decision exists, not every single line.
- Keep generated files out of hand edits.
- Test on a narrow phone screen as well as a desktop browser.
- If a change affects chess rules, add a Rust unit test for it.
