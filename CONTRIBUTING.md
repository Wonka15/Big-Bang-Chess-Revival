# Contributing

Thanks for your interest in Big Bang Chess Revival! Contributions can improve the chess experience, accessibility, performance, documentation, preservation research, and developer tools.

## Before you start

1. Read the [README](README.md) for the project overview and setup.
2. Read the [Beginner Developer Guide](docs/BEGINNER_GUIDE.md) for the architecture and code conventions.
3. Read [AGENTS.md](AGENTS.md) if you are using an AI coding agent.
4. For substantial changes, open an issue first so the proposed direction can be discussed.

## Development workflow

1. Fork the repository or create a focused feature branch from the latest `main`.
2. Keep each change small and focused. Avoid unrelated formatting or generated-file changes.
3. Add or update tests when changing behavior.
4. Run the relevant checks listed below.
5. Open a pull request against `main`, describing the change, tests, and any known limitations.

Do not push directly to `main` unless the repository maintainer explicitly asks you to.

## Useful checks

Run the Rust chess-engine tests:

```sh
cargo test --manifest-path engine/Cargo.toml
```

Check the browser JavaScript syntax:

```sh
node --check src/app.js
```

Build the browser WebAssembly package:

```sh
cd engine
wasm-pack build --target web --out-dir ../pkg --release
```

For a local browser session, serve the repository root over HTTP:

```sh
python3 -m http.server 8000
```

Then open http://localhost:8000. The browser loads Three.js from a CDN, so internet access is needed.

## Architecture rules

- Rust in `engine/` owns chess legality and game state.
- JavaScript in `src/app.js` coordinates the interface and Three.js scene; do not add a competing JavaScript rules engine.
- `pkg/` is generated WebAssembly output. Rebuild it rather than editing it manually.
- Keep the browser usable with touch, mouse, and responsive layouts.
- Keep optional effects graceful on lower-powered devices.
- The Rattle folder is experimental research, not a production dependency.

## Code and documentation style

We want the code to be approachable for junior developers. Prefer clear names, small functions, and comments that explain non-obvious decisions.

Use the project's comment markers when they help:
- 🟩 **GREEN — WHAT THIS DOES**
- 🟦 **BLUE — HOW IT CONNECTS**
- 🟪 **PURPLE — BEGINNER TIP**

Do not add comments that merely repeat the code.

## Assets and licensing

Use original code and assets, or material whose license clearly permits the intended use. Do not commit original commercial-game files, extracted artwork, music, fonts, or other third-party assets without permission. Preserve provenance and licensing notes for contributed assets.

## Pull request checklist

- [ ] The change has one clear purpose.
- [ ] Relevant tests or checks were run, and their actual results are included.
- [ ] Documentation is updated where behavior or setup changed.
- [ ] No credentials, private keys, tokens, or local build artifacts are included.
- [ ] Mobile/touch and desktop behavior have been considered when relevant.
- [ ] Known limitations and follow-up work are clearly stated.

The maintainer reviews and approves changes before they are merged or deployed.
