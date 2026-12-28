// 🟩 WHAT THIS DOES: the computer player. It looks a few moves ahead and picks the move it likes best.
// 🟦 HOW IT CONNECTS: lib.rs calls choose_move(). The chess crate supplies every legal move, so it can't cheat.
// 🟪 BEGINNER TIP: to change how strong a level is, edit the numbers in Level::settings() below.

use chess::{BitBoard, Board, ChessMove, Color, MoveGen, Piece, Square, EMPTY};

#[derive(Clone, Copy, PartialEq, Debug)]
pub enum Level {
    Easy,
    Medium,
    Hard,
}

struct Settings {
    depth: i32,  // How many moves ahead it looks, counting both sides.
    nodes: u32,  // The most positions it may look at. This keeps phones from freezing.
    margin: i32, // How much worse than the best a move may be and still get picked. 100 = one pawn.
}

impl Level {
    pub fn from_name(name: &str) -> Level {
        match name {
            "easy" => Level::Easy,
            "hard" => Level::Hard,
            _ => Level::Medium,
        }
    }

    fn settings(self) -> Settings {
        match self {
            Level::Easy => Settings { depth: 1, nodes: 5_000, margin: 90 },
            Level::Medium => Settings { depth: 2, nodes: 40_000, margin: 15 },
            Level::Hard => Settings { depth: 6, nodes: 200_000, margin: 8 },
        }
    }
}

const MATE: i32 = 100_000;
const INFINITY: i32 = 1_000_000;

struct Search {
    nodes: u32,
    limit: u32,
    stopped: bool,
}

// 🟩 Picks a move, or None when the game is over. "seen" holds the positions already played, so it avoids going
// in circles. "seed" is any number: it chooses between moves that are about equally good, so games differ.
pub fn choose_move(board: &Board, level: Level, seed: u32, seen: &[u64]) -> Option<ChessMove> {
    let settings = level.settings();
    let mut moves = ordered_moves(board, false);
    if moves.is_empty() {
        return None;
    }
    let mut search = Search { nodes: 0, limit: settings.nodes, stopped: false };
    let mut good = vec![moves[0]];

    // Look one move ahead, then two, then three... Each round tries the best moves of the last round first.
    for depth in 1..=settings.depth {
        let mut best = -INFINITY;
        let mut scored: Vec<(ChessMove, i32)> = Vec::with_capacity(moves.len());
        for &mv in &moves {
            let next = board.make_move_new(mv);
            let floor = (best - settings.margin - 1).max(-INFINITY);
            let score = if seen.contains(&next.get_hash()) {
                0 // Repeating an old position leads to a draw.
            } else {
                -search.look(&next, depth - 1, -INFINITY, -floor, 1)
            };
            if search.stopped {
                break;
            }
            best = best.max(score);
            scored.push((mv, score));
        }
        if search.stopped {
            break; // This round is unfinished, so keep the answer from the round before.
        }
        scored.sort_by_key(|&(_, score)| -score);
        // A forced checkmate is always played at once. Otherwise anything within the margin will do.
        let margin = if best.abs() > MATE - 1000 { 0 } else { settings.margin };
        good = scored.iter().filter(|&&(_, score)| score >= best - margin).map(|&(mv, _)| mv).collect();
        moves = scored.into_iter().map(|(mv, _)| mv).collect();
        if best > MATE - 1000 {
            break;
        }
    }
    Some(good[seed as usize % good.len()])
}

impl Search {
    // 🟩 Scores a position for the side to move by trying every move and every reply (called alpha-beta search).
    // 🟪 BEGINNER TIP: alpha is the best we already have and beta is what the other side will allow. Once a move is
    // too good for the other side to allow, the rest can be skipped.
    fn look(&mut self, board: &Board, depth: i32, mut alpha: i32, beta: i32, ply: i32) -> i32 {
        self.nodes += 1;
        if self.nodes > self.limit {
            self.stopped = true;
            return 0;
        }
        let in_check = *board.checkers() != EMPTY;
        // Never stop looking in the middle of a check.
        let depth = if in_check && ply < 12 { depth.max(0) + 1 } else { depth };
        if depth <= 0 {
            return self.finish_trades(board, alpha, beta, ply);
        }
        let moves = ordered_moves(board, false);
        if moves.is_empty() {
            return if in_check { ply - MATE } else { 0 }; // Checkmate (sooner is worse) or stalemate.
        }
        let mut best = -INFINITY;
        for mv in moves {
            let score = -self.look(&board.make_move_new(mv), depth - 1, -beta, -alpha, ply + 1);
            if self.stopped {
                return 0;
            }
            best = best.max(score);
            alpha = alpha.max(best);
            if alpha >= beta {
                break;
            }
        }
        best
    }

    // 🟩 Plays out captures before judging. Without this it would grab a guarded pawn with its queen.
    fn finish_trades(&mut self, board: &Board, mut alpha: i32, beta: i32, ply: i32) -> i32 {
        self.nodes += 1;
        if MoveGen::new_legal(board).len() == 0 {
            return if *board.checkers() != EMPTY { ply - MATE } else { 0 };
        }
        let mut best = judge(board);
        alpha = alpha.max(best);
        if alpha >= beta || self.nodes > self.limit {
            return best;
        }
        for mv in ordered_moves(board, true) {
            best = best.max(-self.finish_trades(&board.make_move_new(mv), -beta, -alpha, ply + 1));
            alpha = alpha.max(best);
            if alpha >= beta {
                break;
            }
        }
        best
    }
}

// 🟩 Lists the legal moves with the most promising first: big captures by small pieces, then promotions.
fn ordered_moves(board: &Board, captures_only: bool) -> Vec<ChessMove> {
    let mut list = MoveGen::new_legal(board);
    if captures_only {
        list.set_iterator_mask(*board.color_combined(!board.side_to_move()));
    }
    let mut moves: Vec<ChessMove> = list.collect();
    moves.sort_by_cached_key(|mv| {
        let taken = board.piece_on(mv.get_dest()).map_or(0, |piece| 10 * value(piece));
        let mover = board.piece_on(mv.get_source()).map_or(0, value);
        let promoted = mv.get_promotion().map_or(0, value);
        -(if taken > 0 { taken - mover } else { 0 } + promoted)
    });
    moves
}

fn value(piece: Piece) -> i32 {
    match piece {
        Piece::Pawn => 100,
        Piece::Knight => 320,
        Piece::Bishop => 330,
        Piece::Rook => 500,
        Piece::Queen => 900,
        Piece::King => 0,
    }
}

// 🟩 Judges a position without looking ahead. Positive is good for the side to move.
fn judge(board: &Board) -> i32 {
    let mut army = [0; 2];
    for (index, color) in [Color::White, Color::Black].into_iter().enumerate() {
        for piece in [Piece::Pawn, Piece::Knight, Piece::Bishop, Piece::Rook, Piece::Queen] {
            army[index] += (*board.pieces(piece) & *board.color_combined(color)).popcnt() as i32 * value(piece);
        }
    }
    let endgame = army[0] + army[1] < 2600;
    let mut score = army[0] - army[1];
    for color in [Color::White, Color::Black] {
        let sign = if color == Color::White { 1 } else { -1 };
        for square in BitBoard::new(board.color_combined(color).0) {
            if let Some(piece) = board.piece_on(square) {
                score += sign * place(piece, square, color, endgame);
            }
        }
    }
    // A lone king is driven to the edge, with the winning king close by. That is how checkmates are finished.
    for (index, winner) in [Color::White, Color::Black].into_iter().enumerate() {
        if army[1 - index] == 0 && army[index] >= 500 {
            let sign = if winner == Color::White { 1 } else { -1 };
            let (hunter, lone) = (board.king_square(winner), board.king_square(!winner));
            score += sign * (20 * from_center(lone) + 8 * (14 - steps(hunter, lone)));
        }
    }
    if board.side_to_move() == Color::White { score } else { -score }
}

// 🟩 Small bonuses for standing on useful squares.
fn place(piece: Piece, square: Square, color: Color, endgame: bool) -> i32 {
    let file = square.get_file().to_index() as i32;
    let rank = square.get_rank().to_index() as i32;
    let forward = if color == Color::White { rank } else { 7 - rank }; // 0 is this side's own back row.
    let center = 6 - from_center(square); // 6 in the middle of the board, 0 in the corners.
    match piece {
        Piece::Pawn if endgame => forward * forward * 3,
        Piece::Pawn => forward * 3 + if (3..=4).contains(&file) { (forward.min(3) - 1) * 16 } else { 0 },
        Piece::Knight => center * 8 - 30,
        Piece::Bishop => center * 4 - if forward == 0 { 15 } else { 0 },
        Piece::Rook => if forward == 6 { 20 } else if (3..=4).contains(&file) { 6 } else { 0 },
        Piece::Queen => center * 2,
        Piece::King if endgame => center * 6,
        // Early on the king hides in a corner, which is where castling takes it.
        Piece::King => -forward * 25 + if file == 6 || file == 2 { 30 } else if file == 4 { 0 } else { -10 },
    }
}

fn from_center(square: Square) -> i32 {
    let away = |n: usize| if n < 4 { 3 - n as i32 } else { n as i32 - 4 };
    away(square.get_file().to_index()) + away(square.get_rank().to_index())
}

fn steps(a: Square, b: Square) -> i32 {
    let file = a.get_file().to_index() as i32 - b.get_file().to_index() as i32;
    let rank = a.get_rank().to_index() as i32 - b.get_rank().to_index() as i32;
    file.abs() + rank.abs()
}

#[cfg(test)]
mod tests {
    use super::*;
    use chess::BoardStatus;
    use std::str::FromStr;

    const LEVELS: [Level; 3] = [Level::Easy, Level::Medium, Level::Hard];

    fn pick(position: &str, level: Level, seed: u32) -> (Board, ChessMove) {
        let board = Board::from_str(position).unwrap();
        (board, choose_move(&board, level, seed, &[]).unwrap())
    }

    // Plays two levels against each other and returns the final position.
    fn play(white: Level, black: Level, seed: u32, limit: usize) -> Board {
        let mut board = Board::default();
        let mut seen = vec![board.get_hash()];
        for turn in 0..limit {
            let level = if turn % 2 == 0 { white } else { black };
            let Some(mv) = choose_move(&board, level, seed + turn as u32 * 7, &seen) else { break };
            assert!(board.legal(mv));
            board = board.make_move_new(mv);
            seen.push(board.get_hash());
        }
        board
    }

    fn material(board: &Board, color: Color) -> i32 {
        board.color_combined(color).map(|square| value(board.piece_on(square).unwrap())).sum()
    }

    #[test]
    fn every_level_plays_checkmate_in_one_for_both_sides() {
        for level in LEVELS {
            for seed in 0..5 {
                for position in ["6k1/5ppp/8/8/8/8/5PPP/R5K1 w - - 0 1", "r5k1/5ppp/8/8/8/8/5PPP/6K1 b - - 0 1"] {
                    let (board, mv) = pick(position, level, seed);
                    assert_eq!(board.make_move_new(mv).status(), BoardStatus::Checkmate, "{level:?} {mv}");
                }
            }
        }
    }

    #[test]
    fn every_level_takes_a_free_queen_but_not_a_guarded_pawn() {
        for level in LEVELS {
            for seed in 0..5 {
                let (_, mv) = pick("4k3/8/8/3q4/4P3/8/8/4K3 w - - 0 1", level, seed);
                assert_eq!(mv.to_string(), "e4d5", "{level:?}");
                let (_, mv) = pick("4k3/2p5/3p4/8/8/8/3Q4/3RK3 w - - 0 1", level, seed);
                assert_ne!(mv.to_string(), "d2d6", "{level:?}");
            }
        }
    }

    #[test]
    fn opening_moves_vary() {
        let mut openings: Vec<String> = (0..30).map(|seed| pick("rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1", Level::Medium, seed).1.to_string()).collect();
        openings.sort();
        openings.dedup();
        println!("openings: {openings:?}");
        assert!(openings.len() > 1);
        assert!(!openings.contains(&"a2a3".to_string()), "Medium should fight for the center");
    }

    #[test]
    fn hard_beats_easy() {
        for seed in 0..4 {
            let board = play(Level::Hard, Level::Easy, seed, 160);
            println!("game {seed}: {:?} {board}", board.status());
            assert!(material(&board, Color::White) > material(&board, Color::Black));
            let board = play(Level::Easy, Level::Hard, seed, 160);
            println!("game {seed} swapped: {:?} {board}", board.status());
            assert!(material(&board, Color::Black) > material(&board, Color::White));
        }
    }

    #[test]
    fn hard_finishes_a_queen_endgame() {
        let mut board = Board::from_str("8/8/8/4k3/8/8/8/1Q2K3 w - - 0 1").unwrap();
        let mut seen = vec![board.get_hash()];
        // 40 moves each is well inside the 50-move rule.
        for _ in 0..80 {
            let Some(mv) = choose_move(&board, Level::Hard, 1, &seen) else { break };
            board = board.make_move_new(mv);
            seen.push(board.get_hash());
        }
        assert_eq!(board.status(), BoardStatus::Checkmate, "{board}");
    }
}
