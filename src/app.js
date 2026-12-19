import { Chess } from "https://cdn.jsdelivr.net/npm/chess.js@1.4.0/+esm";
const game = new Chess();
const boardElement = document.querySelector("#chessboard");
const turnName = document.querySelector("#turn-name");
const gameStatus = document.querySelector("#game-status");
const moveCount = document.querySelector("#move-count");
const moveList = document.querySelector("#move-list");
const hint = document.querySelector("#hint");
const symbols = {wk:"♔",wq:"♕",wr:"♖",wb:"♗",wn:"♘",wp:"♙",bk:"♚",bq:"♛",br:"♜",bb:"♝",bn:"♞",bp:"♟"};
let selectedSquare = null;
let legalTargets = [];
let flipped = false;

// Convert a board coordinate into chess notation, such as "e4".
function squareName(row,col){return String.fromCharCode(97+col)+String(8-row)}
function render(){
  boardElement.innerHTML="";
  const board=game.board();
  const rows=flipped?[...board].reverse():board;
  rows.forEach((row,visualRow)=>{
    const cells=flipped?[...row].reverse():row;
    cells.forEach((piece,visualCol)=>{
      const actualRow=flipped?7-visualRow:visualRow;
      const actualCol=flipped?7-visualCol:visualCol;
      const square=squareName(actualRow,actualCol);
      const button=document.createElement("button");
      button.type="button";
      button.className="square "+((actualRow+actualCol)%2===0?"light":"dark");
      button.setAttribute("aria-label",square+(piece?", "+piece.color+" "+piece.type:", empty"));
      if(square===selectedSquare)button.classList.add("selected");
      if(legalTargets.includes(square))button.classList.add(piece?"capture":"legal");
      if(piece){const glyph=document.createElement("span");glyph.className="piece "+(piece.color==="w"?"white":"black");glyph.textContent=symbols[piece.color+piece.type];button.append(glyph)}
      button.addEventListener("click",()=>handleSquare(square));
      boardElement.append(button);
    });
  });
  const whiteToMove=game.turn()==="w";
  gameStatus.textContent=game.isCheckmate()?"Checkmate":game.isDraw()?"Draw":game.isCheck()?"Check!":(whiteToMove?"White":"Black")+" to move";
  turnName.textContent=whiteToMove?"Sun side":"Moon side";
  moveCount.textContent="MOVE "+game.history().length;
  renderMoves();
}
function renderMoves(){
  const history=game.history();moveList.innerHTML="";
  if(!history.length){const empty=document.createElement("li");empty.className="empty-moves";empty.textContent="Your story starts here.";moveList.append(empty);return}
  for(let i=0;i<history.length;i+=2){const item=document.createElement("li");item.textContent=(Math.floor(i/2)+1)+". "+history[i]+(history[i+1]?"   "+history[i+1]:"");moveList.append(item)}
  moveList.scrollTop=moveList.scrollHeight;
}
function handleSquare(square){
  if(selectedSquare&&legalTargets.includes(square)){
    try{game.move({from:selectedSquare,to:square,promotion:"q"});selectedSquare=null;legalTargets=[];hint.textContent="A move made. What will the other side play?";render();return}catch(error){/* Let the player choose a different piece if a move was rejected. */}
  }
  const piece=game.get(square);
  if(piece&&piece.color===game.turn()&&!game.isGameOver()){
    selectedSquare=square;legalTargets=game.moves({square,verbose:true}).map(move=>move.to);hint.textContent="Choose a highlighted destination.";
  }else{selectedSquare=null;legalTargets=[];hint.textContent="Select one of your pieces to see its legal moves."}
  render();
}
document.querySelector("#new-game").addEventListener("click",()=>{game.reset();selectedSquare=null;legalTargets=[];hint.textContent="A fresh game. Sun moves first.";render()});
document.querySelector("#flip-board").addEventListener("click",()=>{flipped=!flipped;render()});
render();