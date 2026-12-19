# Python Tools — Big Bang Chess Revival

This folder is designed to be beginner-friendly. You do **not** need Python to
play the browser game or use the planned native Mac app. These are optional
developer and chess-research tools.

## macOS: easiest setup

1. Make sure Python 3 is installed. If not, get it from
   https://www.python.org/downloads/macos/
2. In Finder, open the repository's `python` folder.
3. Double-click `setup.command` once. It creates a private environment in
   `.venv` and installs the small dependency list.
4. Double-click `demo.command` whenever you want to run the sample.

If macOS blocks a script, Control-click it in Finder and choose **Open**.
Only run scripts from a repository you trust.

## What gets installed?

- `python-chess`: reads chess games (PGN), understands positions, and checks
  legal moves.
- `.venv/`: a project-local Python environment. It keeps these packages
  separate from the rest of your Mac.

## Files

- `setup.command` — one-time setup.
- `demo.command` — run the example.
- `requirements.txt` — Python packages.
- `tools/analyze_pgn.py` — readable example with comments and simple output.

## Add your own PGN

The demo currently checks a built-in example. Later, we can add a simple
file-picker so you can choose a saved chess game without typing commands.

## How Python fits the project

- JavaScript: the game interface.
- Rust: the core chess rules and WebAssembly engine.
- Python: optional analysis, PGN utilities, testing, and research helpers.

Python is not bundled into the Mac app by this starter setup. That keeps the
DMG small and avoids making everyday players install Python. We can bundle
Python later if a feature genuinely needs it.
