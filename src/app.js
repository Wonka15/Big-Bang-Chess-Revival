import init, { ChessEngine } from "../pkg/big_bang_chess_engine.js";

const symbols = { wk:"♔",wq:"♕",wr:"♖",wb:"♗",wn:"♘",wp:"♙",bk:"♚",bq:"♛",br:"♜",bb:"♝",bn:"♞",bp:"♟" };
const boardElement = document.querySelector("#chessboard");
const turnName = document.querySelector("#turn-name");
const gameStatus = document.querySelector("#game-status");
const moveCount = document.querySelector("#move-count");
const moveList = document.querySelector("#move-list");
const hint = document.querySelector("#hint");

let game;
let selectedSquare = null;
let legalTargets = [];
let flipped = false;

function squareName(row, col) {
  return String.fromCharCode(97 + col) + String(8 - row);
}

function renderMoves() {
  const history = game.moveHistory();
  moveList.innerHTML = "";
  if (!history.length) {
    const empty = document.createElement("li");
    empty.className = "empty-moves";
    empty.textContent = "Your story starts here.";
    moveList.append(empty);
    return;
  }
  for (let i = 0; i < history.length; i += 2) {
    const item = document.createElement("li");
    const white = history[i].slice(0, 2) + " → " + history[i].slice(2, 4);
    const blackMove = history[i + 1]
      ? "   " + history[i + 1].slice(0, 2) + " → " + history[i + 1].slice(2, 4)
      : "";
    item.textContent = (Math.floor(i / 2) + 1) + ". " + white + blackMove;
    moveList.append(item);
  }
  moveList.scrollTop = moveList.scrollHeight;
}

function render() {
  boardElement.innerHTML = "";
  for (let visualRow = 0; visualRow < 8; visualRow++) {
    for (let visualCol = 0; visualCol < 8; visualCol++) {
      const actualRow = flipped ? 7 - visualRow : visualRow;
      const actualCol = flipped ? 7 - visualCol : visualCol;
      const square = squareName(actualRow, actualCol);
      const piece = game.piece_at(square);
      const button = document.createElement("button");
      button.type = "button";
      button.className = "square " + ((actualRow + actualCol) % 2 === 0 ? "light" : "dark");
      button.setAttribute("aria-label", square + (piece ? ", " + piece : ", empty"));
      if (square === selectedSquare) button.classList.add("selected");
      if (legalTargets.includes(square)) button.classList.add(piece ? "capture" : "legal");
      if (piece) {
        const glyph = document.createElement("span");
        glyph.className = "piece " + (piece[0] === "w" ? "white" : "black");
        glyph.textContent = symbols[piece];
        button.append(glyph);
      }
      button.addEventListener("click", () => handleSquare(square));
      boardElement.append(button);
    }
  }

  const whiteToMove = game.turn() === "w";
  const status = game.status();
  gameStatus.textContent = status === "checkmate" ? "Checkmate"
    : status === "stalemate" ? "Stalemate"
    : game.isCheck() ? "Check!"
    : (whiteToMove ? "White" : "Black") + " to move";
  turnName.textContent = whiteToMove ? "Sun side" : "Moon side";
  moveCount.textContent = "MOVE " + game.moveCount();
  renderMoves();
}

function handleSquare(square) {
  if (game.status() !== "ongoing") return;
  if (selectedSquare && legalTargets.includes(square)) {
    const moved = game.makeMove(selectedSquare, square, "q");
    if (moved) {
      selectedSquare = null;
      legalTargets = [];
      hint.textContent = "A move made. What will the other side play?";
      render();
      return;
    }
  }

  const piece = game.piece_at(square);
  const currentSide = game.turn();
  if (piece && piece[0] === currentSide) {
    selectedSquare = square;
    legalTargets = Array.from(game.legalMovesFrom(square));
    hint.textContent = "Choose a highlighted destination. Pawn promotion defaults to a queen.";
  } else {
    selectedSquare = null;
    legalTargets = [];
    hint.textContent = "Select one of your pieces to see its legal moves.";
  }
  render();
}

document.querySelector("#new-game").addEventListener("click", () => {
  game.reset();
  selectedSquare = null;
  legalTargets = [];
  hint.textContent = "A fresh game. Sun moves first.";
  render();
});
document.querySelector("#flip-board").addEventListener("click", () => {
  flipped = !flipped;
  render();
});

async function start() {
  await init();
  game = new ChessEngine();
  render();
}
start().catch(error => {
  console.error("Could not load the Rust chess engine:", error);
  gameStatus.textContent = "Engine failed to load";
  hint.textContent = "The WebAssembly engine did not load. Check that the site build created the pkg folder.";
});