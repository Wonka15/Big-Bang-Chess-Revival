// Rattle Rust-dialect starter: coordinate conversion for the chess board.
// This file is intentionally dependency-free so it can be brought into a
// Rattle crate as the first small verification target.

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub struct Square {
    pub file: u8,
    pub rank: u8,
}

pub fn square_index(square: Square) -> Option<u8> {
    if square.file < 8 && square.rank < 8 {
        Some(square.rank * 8 + square.file)
    } else {
        None
    }
}

pub fn is_valid_square(square: Square) -> bool {
    square_index(square).is_some()
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn corners_map_to_board_edges() {
        assert_eq!(square_index(Square { file: 0, rank: 0 }), Some(0));
        assert_eq!(square_index(Square { file: 7, rank: 7 }), Some(63));
    }

    #[test]
    fn rejects_coordinates_outside_the_board() {
        assert_eq!(square_index(Square { file: 8, rank: 0 }), None);
        assert_eq!(square_index(Square { file: 0, rank: 8 }), None);
    }
}
