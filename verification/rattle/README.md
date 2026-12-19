# Rattle verification experiment

This folder is the Rattle research track for Big Bang Chess Revival.

## Why it is separate from the browser engine

The playable browser engine is Rust compiled to WebAssembly. Rattle is being explored as a verification environment for small, high-value rule functions and invariants. It is not currently part of the deployed browser bundle.

Anthropic's published Rattle research preview currently targets x86-64 Linux, has an incomplete standard library, and is not security audited. It does not currently provide a WebAssembly target. Therefore we must not claim that the browser's Rust/WASM executable has been verified by Rattle.

## First verification targets

1. Board-coordinate conversion stays inside the 8×8 board.
2. A legal move never leaves the moving side's king in check.
3. Castling is allowed only when the king and rook rights exist and the king does not cross an attacked square.
4. En passant removes exactly the captured pawn.
5. Promotion replaces a pawn with one of the permitted pieces.

## Current status

The initial Rattle source experiment is intentionally small. It uses the Rust dialect supported by Rattle's .rs source files. It is a starting point for adding requires / ensures contracts and AnTT proofs once the toolchain is available on a supported x86-64 Linux environment.

Do not describe this experiment as a completed proof. The Rattle project itself labels the release a research preview and documents known limitations.
