# macOS desktop app

Big Bang Chess is packaged with Tauri 2. The desktop window uses the existing HTML/CSS/JavaScript interface, while the chess rules remain in the Rust engine compiled to WebAssembly.

## Build on a Mac

Install Rust, the Xcode Command Line Tools, and the Tauri prerequisites for macOS. Then from the repository root:

```sh
rustup target add wasm32-unknown-unknown
cargo install wasm-pack --locked
cd engine
wasm-pack build --target web --out-dir ../pkg --release
cd ..
mkdir -p app-dist
cp index.html app-dist/
cp -R src app-dist/src
cp -R pkg app-dist/pkg
cargo install tauri-cli --version "^2" --locked
cargo tauri build --manifest-path src-tauri/Cargo.toml --bundles dmg
```

The generated DMG is placed under `src-tauri/target/<rust-target>/release/bundle/dmg/`.

## Intel and Apple Silicon

- Intel: `x86_64-apple-darwin`
- Apple Silicon: `aarch64-apple-darwin`

GitHub Actions builds on a matching macOS runner for each architecture. Pushing a version tag such as `v0.1.0` builds both installers and publishes them as assets in a GitHub Release.

## First-release caveats

The first builds are unsigned and not notarized. macOS may show a Gatekeeper warning when opening them. A Developer ID certificate and Apple notarization credentials are needed to provide the smoothest first-launch experience. Do not bypass security warnings unless you trust the source and have verified the release.
