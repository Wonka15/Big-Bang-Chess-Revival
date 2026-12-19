"""
Big Bang Chess Revival — beginner Python demo

This small tool reads a sample chess game, checks its moves, and prints
a simple summary. It is a standalone Python helper; it does not replace
the Rust chess engine used by the game.
"""

import io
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


def main() -> None:
    game = chess.pgn.read_game(io.StringIO(SAMPLE_PGN))
    if game is None:
        raise SystemExit("Could not read the sample game.")

    board = game.board()
    move_count = 0

    print("Big Bang Chess Revival — Python Demo")
    print("------------------------------------")
    print(f"Game: {game.headers.get('Event', 'Untitled')}")
    print(f"Players: {game.headers.get('White', 'White')} vs "
          f"{game.headers.get('Black', 'Black')}")
    print("")

    for move in game.mainline_moves():
        if move not in board.legal_moves:
            raise SystemExit(f"Illegal move found: {move.uci()}")
        san = board.san(move)
        board.push(move)
        move_count += 1
        print(f"{move_count:>2}. {san}")

    print("")
    print(f"Moves checked: {move_count}")
    print(f"Result: {game.headers.get('Result', '*')}")
    print(f"Checkmate: {'Yes' if board.is_checkmate() else 'No'}")
    print("")
    print("Python is working. You're ready to add more chess tools!")


if __name__ == "__main__":
    main()
