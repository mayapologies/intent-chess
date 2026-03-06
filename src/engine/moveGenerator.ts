import type { BoardState, Color, GameState, Move, Position } from './types';
import { pieceMovers } from './pieces';

export function findKing(board: BoardState, color: Color): Position | null {
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const p = board[r][c];
      if (p && p.type === 'king' && p.color === color) {
        return { row: r, col: c };
      }
    }
  }
  return null;
}

export function isSquareAttacked(board: BoardState, pos: Position, byColor: Color): boolean {
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const p = board[r][c];
      if (!p || p.color !== byColor) continue;
      const mover = pieceMovers[p.type];
      // Don't pass gameState for attack checks to avoid infinite recursion with castling
      const moves = mover.getMoves(board, { row: r, col: c }, byColor);
      if (moves.some((m) => m.to.row === pos.row && m.to.col === pos.col)) {
        return true;
      }
    }
  }
  return false;
}

export function isInCheck(board: BoardState, color: Color): boolean {
  const kingPos = findKing(board, color);
  if (!kingPos) return false;
  const enemy = color === 'white' ? 'black' : 'white';
  return isSquareAttacked(board, kingPos, enemy);
}

function getCastlingMoves(board: BoardState, color: Color, gameState: GameState): Move[] {
  const moves: Move[] = [];
  const row = color === 'white' ? 7 : 0;
  const enemy = color === 'white' ? 'black' : 'white';
  const kingMoved = color === 'white' ? gameState.castlingRights.whiteKingMoved : gameState.castlingRights.blackKingMoved;

  // King must be on starting square and not moved
  const kingPos = { row, col: 4 };
  const kingPiece = board[row][4];
  if (!kingPiece || kingPiece.type !== 'king' || kingPiece.color !== color) return moves;
  if (kingMoved) return moves;

  // King must not be in check
  if (isSquareAttacked(board, kingPos, enemy)) return moves;

  // Kingside castling
  const rookHMoved = color === 'white' ? gameState.castlingRights.whiteRookHMoved : gameState.castlingRights.blackRookHMoved;
  if (!rookHMoved) {
    const rookPiece = board[row][7];
    if (rookPiece && rookPiece.type === 'rook' && rookPiece.color === color) {
      if (!board[row][5] && !board[row][6]) {
        if (!isSquareAttacked(board, { row, col: 5 }, enemy) &&
            !isSquareAttacked(board, { row, col: 6 }, enemy)) {
          moves.push({ from: kingPos, to: { row, col: 6 } });
        }
      }
    }
  }

  // Queenside castling
  const rookAMoved = color === 'white' ? gameState.castlingRights.whiteRookAMoved : gameState.castlingRights.blackRookAMoved;
  if (!rookAMoved) {
    const rookPiece = board[row][0];
    if (rookPiece && rookPiece.type === 'rook' && rookPiece.color === color) {
      if (!board[row][1] && !board[row][2] && !board[row][3]) {
        if (!isSquareAttacked(board, { row, col: 3 }, enemy) &&
            !isSquareAttacked(board, { row, col: 2 }, enemy)) {
          moves.push({ from: kingPos, to: { row, col: 2 } });
        }
      }
    }
  }

  return moves;
}

export function applyMove(board: BoardState, move: Move, gameState?: GameState): BoardState {
  const newBoard = board.map((row) => [...row]);
  const piece = newBoard[move.from.row][move.from.col];
  newBoard[move.from.row][move.from.col] = null;

  if (move.promotion && piece) {
    newBoard[move.to.row][move.to.col] = { type: move.promotion, color: piece.color };
  } else {
    newBoard[move.to.row][move.to.col] = piece;
  }

  // Handle castling — move the rook
  if (piece && piece.type === 'king' && Math.abs(move.to.col - move.from.col) === 2) {
    const row = move.from.row;
    if (move.to.col === 6) {
      // Kingside: rook from h-file to f-file
      newBoard[row][5] = newBoard[row][7];
      newBoard[row][7] = null;
    } else if (move.to.col === 2) {
      // Queenside: rook from a-file to d-file
      newBoard[row][3] = newBoard[row][0];
      newBoard[row][0] = null;
    }
  }

  // Handle en passant capture — remove the captured pawn
  if (piece && piece.type === 'pawn' && gameState?.enPassantTarget) {
    if (move.to.row === gameState.enPassantTarget.row && move.to.col === gameState.enPassantTarget.col) {
      // The captured pawn is on the same column as the target but on the row we came from
      newBoard[move.from.row][move.to.col] = null;
    }
  }

  return newBoard;
}

export function applyMoveWithState(board: BoardState, move: Move, gameState: GameState): { board: BoardState; gameState: GameState } {
  const newBoard = applyMove(board, move, gameState);
  const piece = board[move.from.row][move.from.col];
  const newCastling = { ...gameState.castlingRights };

  // Update castling rights when king moves
  if (piece?.type === 'king') {
    if (piece.color === 'white') newCastling.whiteKingMoved = true;
    else newCastling.blackKingMoved = true;
  }

  // Update castling rights when rook moves or is captured
  // Rook moves from its starting square
  if (piece?.type === 'rook') {
    if (move.from.row === 7 && move.from.col === 0) newCastling.whiteRookAMoved = true;
    if (move.from.row === 7 && move.from.col === 7) newCastling.whiteRookHMoved = true;
    if (move.from.row === 0 && move.from.col === 0) newCastling.blackRookAMoved = true;
    if (move.from.row === 0 && move.from.col === 7) newCastling.blackRookHMoved = true;
  }
  // Rook captured on its starting square
  if (move.to.row === 7 && move.to.col === 0) newCastling.whiteRookAMoved = true;
  if (move.to.row === 7 && move.to.col === 7) newCastling.whiteRookHMoved = true;
  if (move.to.row === 0 && move.to.col === 0) newCastling.blackRookAMoved = true;
  if (move.to.row === 0 && move.to.col === 7) newCastling.blackRookHMoved = true;

  // Set en passant target on double pawn push
  let enPassantTarget: Position | null = null;
  if (piece?.type === 'pawn' && Math.abs(move.to.row - move.from.row) === 2) {
    const epRow = (move.from.row + move.to.row) / 2;
    enPassantTarget = { row: epRow, col: move.from.col };
  }

  return {
    board: newBoard,
    gameState: {
      castlingRights: newCastling,
      enPassantTarget,
    },
  };
}

/** Generate all pseudo-legal moves, then filter out those that leave the king in check. */
export function generateLegalMoves(board: BoardState, color: Color, gameState?: GameState): Move[] {
  const pseudoMoves: Move[] = [];
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const p = board[r][c];
      if (!p || p.color !== color) continue;
      const mover = pieceMovers[p.type];
      pseudoMoves.push(...mover.getMoves(board, { row: r, col: c }, color, gameState));
    }
  }

  // Add castling moves (generated here to avoid circular dependency)
  if (gameState) {
    pseudoMoves.push(...getCastlingMoves(board, color, gameState));
  }

  return pseudoMoves.filter((move) => {
    const after = applyMove(board, move, gameState);
    return !isInCheck(after, color);
  });
}
