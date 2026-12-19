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
4. Double-click `launch.command` whenever you want to open the graphical Python Workshop.

If macOS blocks a script, Control-click it in Finder and choose **Open**.
Only run scripts from a repository you trust.

## What gets installed?

- `python-chess`: reads chess games (PGN), understands positions, and checks
  legal moves.
- `.venv/`: a project-local Python environment. It keeps these packages
  separate from the rest of your Mac.

## Files

- `setup.command` — one-time setup.
- `launch.command` — open the graphical Python Workshop.
- `demo.command` — run the original terminal-based example.
- `tools/control_panel.py` — graphical workshop with sample analysis, PGN file opening, and quick rule checks.
- `requirements.txt` — Python packages.
- `tools/analyze_pgn.py` — readable example with comments and simple output.

## Use the graphical Python Workshop

After setup, double-click `launch.command`. The window has three main actions:

- **Analyze sample game** — checks the built-in example.
- **Open a PGN file…** — choose a chess game from Finder and review its moves.
- **Run quick checks** — checks a few basic chess rules and reports pass/fail.

The workshop uses Tkinter (normally included with the official python.org macOS
installer) and `python-chess`. If Python reports that Tkinter is unavailable,
install a Python distribution that includes Tk support, then run setup again.

## How Python fits the project

- JavaScript: the game interface.
- Rust: the core chess rules and WebAssembly engine.
- Python: optional analysis, PGN utilities, testing, and research helpers.

Python is not bundled into the Mac app by this starter setup. That keeps the
DMG small and avoids making everyday players install Python. We can bundle
Python later if a feature genuinely needs it.
