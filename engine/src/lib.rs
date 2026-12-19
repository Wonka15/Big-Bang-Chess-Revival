use chess::{Board, BoardStatus, ChessMove, Color, MoveGen, Piece, Square};
use js_sys::Array;
use std::str::FromStr;
use wasm_bindgen::prelude::*;

// 🟩 ENGINE RULE: Rust owns chess legality. JavaScript only asks for the result.

#[wasm_bindgen]
pub struct ChessEngine {
    board: Board,
    history: Vec<String>,
}

#[wasm_bindgen]
impl ChessEngine {
    #[wasm_bindgen(constructor)]
    pub fn new() -> ChessEngine {
        ChessEngine { board: Board::default(), history: Vec::new() }
    }

    pub fn reset(&mut self) {
        self.board = Board::default();
        self.history.clear();
    }

    pub fn turn(&self) -> String {
        if self.board.side_to_move() == Color::White { "w" } else { "b" }.to_string()
    }

    pub fn piece_at(&self, square_name: &str) -> String {
        let Ok(square) = Square::from_str(square_name) else { return String::new(); };
        let Some(piece) = self.board.piece_on(square) else { return String::new(); };
        let color = self.board.color_on(square).unwrap_or(Color::White);
        let letter = match piece {
            Piece::Pawn => "p", Piece::Knight => "n", Piece::Bishop => "b",
            Piece::Rook => "r", Piece::Queen => "q", Piece::King => "k",
        };
        format!("{}{}", if color == Color::White { "w" } else { "b" }, letter)
    }

    #[wasm_bindgen(js_name = legalMovesFrom)]
    // 🟩 Return only legal destinations for the selected piece.
    // 🟪 TIP: MoveGen is the chess crate's legal-move iterator.
    pub fn legal_moves_from(&self, square_name: &str) -> Array {
        let result = Array::new();
        let Ok(square) = Square::from_str(square_name) else { return result; };
        for chess_move in MoveGen::new_legal(&self.board) {
            if chess_move.get_source() == square {
                result.push(&JsValue::from_str(&chess_move.get_dest().to_string()));
            }
        }
        result
    }

    #[wasm_bindgen(js_name = makeMove)]
    pub fn make_move(&mut self, from_name: &str, to_name: &str, promotion: &str) -> bool {
        let (Ok(from), Ok(to)) = (Square::from_str(from_name), Square::from_str(to_name)) else {
            return false;
        };
        let promoted_piece = match promotion {
            "q" => Some(Piece::Queen), "r" => Some(Piece::Rook),
            "b" => Some(Piece::Bishop), "n" => Some(Piece::Knight),
            _ => None,
        };
        let candidate = ChessMove::new(from, to, promoted_piece);
        if !MoveGen::new_legal(&self.board).any(|legal| legal == candidate) {
            return false;
        }
        self.board = self.board.make_move_new(candidate);
        self.history.push(format!("{}{}", from, to));
        true
    }

    // 🟩 COMPUTER PLAYER: Sun or Moon chooses a legal move using a small material search.
    // 🟪 TIP: It looks one reply ahead, keeping the opponent lightweight on phones.
    #[wasm_bindgen(js_name = computerMove)]
    pub fn computer_move(&mut self) -> bool {
        if self.board.status() != BoardStatus::Ongoing { return false; }
        // 🟩 The computer can now play either color, so a human can choose Sun or Moon.
        let maximizing = self.board.side_to_move() == Color::White;
        let mut chosen: Option<ChessMove> = None;
        let mut best = if maximizing { i32::MIN + 1 } else { i32::MAX };
        for candidate in MoveGen::new_legal(&self.board) {
            let next = self.board.make_move_new(candidate);
            let score = search_position(&next, 1, i32::MIN + 1, i32::MAX);
            if (maximizing && score > best) || (!maximizing && score < best) {
                best = score; chosen = Some(candidate);
            }
        }
        if let Some(mv) = chosen {
            self.board = self.board.make_move_new(mv);
            self.history.push(format!("{}{}", mv.get_source(), mv.get_dest()));
            true
        } else { false }
    }
    pub fn status(&self) -> String {
        match self.board.status() {
            BoardStatus::Ongoing => "ongoing",
            BoardStatus::Checkmate => "checkmate",
            BoardStatus::Stalemate => "stalemate",
        }.to_string()
    }

    #[wasm_bindgen(js_name = isCheck)]
    pub fn is_check(&self) -> bool {
        self.board.checkers().popcnt() > 0
    }

    #[wasm_bindgen(js_name = moveHistory)]
    pub fn move_history(&self) -> Array {
        let result = Array::new();
        for item in &self.history {
            result.push(&JsValue::from_str(item));
        }
        result
    }

    #[wasm_bindgen(js_name = moveCount)]
    pub fn move_count(&self) -> usize {
        self.history.len()
    }
}


// 🟩 GREEN: Positive scores favor Sun; negative scores favor Moon.
fn search_position(board: &Board, depth: u8, mut alpha: i32, mut beta: i32) -> i32 {
    match board.status() {
        BoardStatus::Checkmate => return if board.side_to_move() == Color::White { -100_000 } else { 100_000 },
        BoardStatus::Stalemate => return 0,
        BoardStatus::Ongoing => {}
    }
    if depth == 0 {
        let mut score = 0;
        for (piece, value) in [(Piece::Pawn,100),(Piece::Knight,320),(Piece::Bishop,330),(Piece::Rook,500),(Piece::Queen,900)] {
            let white = (*board.pieces(piece) & *board.color_combined(Color::White)).popcnt() as i32;
            let black = (*board.pieces(piece) & *board.color_combined(Color::Black)).popcnt() as i32;
            score += (white-black)*value;
        }
        return score;
    }
    let maximizing = board.side_to_move() == Color::White;
    let mut best = if maximizing { i32::MIN + 1 } else { i32::MAX };
    for mv in MoveGen::new_legal(board) {
        let next = board.make_move_new(mv);
        let score = search_position(&next,depth-1,alpha,beta);
        if maximizing { best=best.max(score); alpha=alpha.max(best); }
        else { best=best.min(score); beta=beta.min(best); }
        if beta<=alpha { break; }
    }
    best
}
#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn starting_position_has_twenty_legal_moves() {
        assert_eq!(MoveGen::new_legal(&Board::default()).count(), 20);
    }

    #[test]
    fn engine_accepts_legal_moves_and_rejects_illegal_moves() {
        let mut game = ChessEngine::new();
        assert!(game.make_move("e2", "e4", ""));
        assert!(game.make_move("e7", "e5", ""));
        assert!(!game.make_move("e2", "e5", ""));
        assert_eq!(game.move_count(), 2);
    }

    #[test]
    fn computer_moves_for_black_after_suns_move() {
        let mut game = ChessEngine::new();
        assert!(game.make_move("e2", "e4", ""));
        assert_eq!(game.turn(), "b");
        assert!(game.computer_move());
        assert_eq!(game.turn(), "w");
        assert_eq!(game.move_count(), 2);
    }

    #[test]
    fn computer_can_open_as_sun_when_human_chooses_moon() {
        let mut game = ChessEngine::new();
        assert_eq!(game.turn(), "w");
        assert!(game.computer_move());
        assert_eq!(game.turn(), "b");
        assert_eq!(game.move_count(), 1);
    }

    #[test]
    fn detects_checkmate() {
        let mut game = ChessEngine::new();
        assert!(game.make_move("f2", "f3", ""));
        assert!(game.make_move("e7", "e5", ""));
        assert!(game.make_move("g2", "g4", ""));
        assert!(game.make_move("d8", "h4", ""));
        assert_eq!(game.status(), "checkmate");
        assert!(game.is_check());
    }
}
