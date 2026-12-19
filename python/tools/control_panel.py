"""
Big Bang Chess Revival — Python Control Panel

A small Tkinter desktop helper. It is intentionally separate from the Rust
engine and the game itself: it reads PGN files and runs Python-side checks.
"""

from __future__ import annotations

import io
import tkinter as tk
from tkinter import filedialog, messagebox, ttk
from pathlib import Path

import chess
import chess.pgn


SAMPLE_PGN = """[Event "Big Bang Chess Python Demo"]
[Site "Local"]
[Date "2026.12.18"]
[Round "1"]
[White "Sun"]
[Black "Moon"]
[Result "1-0"]

1. e4 e5 2. Bc4 Nc6 3. Qh5 Nf6 4. Qxf7# 1-0
"""


class ChessControlPanel:
    def __init__(self, root: tk.Tk) -> None:
        self.root = root
        root.title("Big Bang Chess — Python Workshop")
        root.geometry("760x540")
        root.minsize(600, 420)

        style = ttk.Style()
        if "clam" in style.theme_names():
            style.theme_use("clam")

        outer = ttk.Frame(root, padding=18)
        outer.pack(fill="both", expand=True)

        ttk.Label(
            outer,
            text="BIG BANG CHESS",
            font=("Helvetica", 20, "bold"),
        ).pack(anchor="w")
        ttk.Label(
            outer,
            text="Python Workshop  •  Optional tools for analysis and testing",
        ).pack(anchor="w", pady=(2, 14))

        actions = ttk.Frame(outer)
        actions.pack(fill="x", pady=(0, 12))

        ttk.Button(
            actions, text="Analyze sample game", command=self.analyze_sample
        ).pack(side="left", padx=(0, 8))
        ttk.Button(
            actions, text="Open a PGN file…", command=self.open_pgn
        ).pack(side="left", padx=(0, 8))
        ttk.Button(
            actions, text="Run quick checks", command=self.run_checks
        ).pack(side="left")

        self.status = tk.StringVar(value="Ready. Choose an action above.")
        ttk.Label(outer, textvariable=self.status).pack(anchor="w", pady=(0, 8))

        result_frame = ttk.LabelFrame(outer, text="Workshop output", padding=8)
        result_frame.pack(fill="both", expand=True)

        self.output = tk.Text(
            result_frame,
            wrap="word",
            height=18,
            font=("Menlo", 11),
            padx=10,
            pady=10,
            borderwidth=0,
        )
        scrollbar = ttk.Scrollbar(
            result_frame, orient="vertical", command=self.output.yview
        )
        self.output.configure(yscrollcommand=scrollbar.set)
        self.output.pack(side="left", fill="both", expand=True)
        scrollbar.pack(side="right", fill="y")

        footer = ttk.Frame(outer)
        footer.pack(fill="x", pady=(10, 0))
        ttk.Label(
            footer,
            text="Python helpers do not replace the Rust chess engine.",
        ).pack(side="left")
        ttk.Button(footer, text="Clear output", command=self.clear).pack(side="right")

        self.write(
            "Welcome!\n\n"
            "• Analyze sample game: checks a built-in miniature game.\n"
            "• Open a PGN file: choose a chess game saved on your Mac.\n"
            "• Run quick checks: tests a few basic chess rules using python-chess.\n\n"
            "No terminal commands are needed after setup.\n"
        )

    def write(self, message: str) -> None:
        self.output.insert("end", message)
        self.output.see("end")

    def clear(self) -> None:
        self.output.delete("1.0", "end")
        self.status.set("Output cleared.")

    def analyze_text(self, pgn_text: str, source: str) -> None:
        stream = io.StringIO(pgn_text)
        game_number = 0
        self.write(f"\n=== {source} ===\n")

        while True:
            game = chess.pgn.read_game(stream)
            if game is None:
                break
            game_number += 1
            board = game.board()
            moves = 0
            self.write(
                f"\nGame {game_number}: "
                f"{game.headers.get('White', 'White')} vs "
                f"{game.headers.get('Black', 'Black')}\n"
            )

            for move in game.mainline_moves():
                if move not in board.legal_moves:
                    self.write(f"ERROR: illegal move at ply {moves + 1}: {move.uci()}\n")
                    return
                board.push(move)
                moves += 1

            self.write(f"Moves checked: {moves}\n")
            self.write(f"Recorded result: {game.headers.get('Result', '*')}\n")
            self.write(f"Final position: {'checkmate' if board.is_checkmate() else 'check' if board.is_check() else 'normal'}\n")

        if game_number == 0:
            self.write("No PGN game was found in that file.\n")
            self.status.set("No game found.")
        else:
            self.write(f"\nFinished. Games analyzed: {game_number}\n")
            self.status.set(f"Finished analyzing {game_number} game(s).")

    def analyze_sample(self) -> None:
        self.analyze_text(SAMPLE_PGN, "Built-in sample game")

    def open_pgn(self) -> None:
        filename = filedialog.askopenfilename(
            title="Choose a chess game",
            filetypes=[("Chess PGN files", "*.pgn"), ("All files", "*.*")],
        )
        if not filename:
            return
        try:
            content = Path(filename).read_text(encoding="utf-8", errors="replace")
            self.analyze_text(content, Path(filename).name)
        except OSError as exc:
            messagebox.showerror("Could not open PGN", str(exc))
            self.status.set("Could not open file.")

    def run_checks(self) -> None:
        self.write("\n=== Quick Python checks ===\n")
        checks = []

        start = chess.Board()
        checks.append(("Starting position has 20 legal moves", start.legal_moves.count() == 20))

        fools_mate = chess.Board()
        for san in ("f3", "e5", "g4", "Qh4#"):
            fools_mate.push_san(san)
        checks.append(("Fool's Mate is detected as checkmate", fools_mate.is_checkmate()))

        kings_only = chess.Board("4k3/8/8/8/8/8/8/4K3 w - - 0 1")
        checks.append(("Kings-only position is recognized as insufficient material",
                       kings_only.is_insufficient_material()))

        for label, passed in checks:
            self.write(f"{'PASS' if passed else 'FAIL'}  {label}\n")

        passed_count = sum(1 for _, passed in checks if passed)
        self.write(f"\n{passed_count}/{len(checks)} checks passed.\n")
        self.status.set(f"{passed_count}/{len(checks)} quick checks passed.")


def main() -> None:
    root = tk.Tk()
    ChessControlPanel(root)
    root.mainloop()


if __name__ == "__main__":
    main()
