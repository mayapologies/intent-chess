import type { BoardState, Piece, PieceType } from './chess';
import type { Move } from './engine';
import { generateLegalMoves, isInCheck } from './engine';

const FILES = 'abcdefgh';
const RANKS = '87654321';

const PIECE_LETTERS: Partial<Record<PieceType, string>> = {
  king: 'K',
  queen: 'Q',
  rook: 'R',
  bishop: 'B',
  knight: 'N',
};

function squareName(row: number, col: number): string {
  return FILES[col] + RANKS[row];
}

/**
 * Convert a move to algebraic notation given the board state BEFORE the move.
 */
export function moveToAlgebraic(
  board: BoardState,
  move: Move,
  boardAfterMove: BoardState,
): string {
  const piece = board[move.from.row][move.from.col];
  if (!piece) return '??';

  // Castling
  if (piece.type === 'king' && Math.abs(move.to.col - move.from.col) === 2) {
    const enemyColor = piece.color === 'white' ? 'black' : 'white';
    let suffix = '';
    if (isInCheck(boardAfterMove, enemyColor)) {
      const enemyMoves = generateLegalMoves(boardAfterMove, enemyColor);
      suffix = enemyMoves.length === 0 ? '#' : '+';
    }
    return (move.to.col === 6 ? 'O-O' : 'O-O-O') + suffix;
  }

  const isCapture = board[move.to.row][move.to.col] !== null ||
    // En passant: pawn moves diagonally to empty square
    (piece.type === 'pawn' && move.from.col !== move.to.col && !board[move.to.row][move.to.col]);
  const dest = squareName(move.to.row, move.to.col);
  const enemyColor = piece.color === 'white' ? 'black' : 'white';

  // Check / checkmate suffix
  let suffix = '';
  if (isInCheck(boardAfterMove, enemyColor)) {
    const enemyMoves = generateLegalMoves(boardAfterMove, enemyColor);
    suffix = enemyMoves.length === 0 ? '#' : '+';
  }

  // Pawn moves
  if (piece.type === 'pawn') {
    let notation = '';
    if (isCapture) {
      notation = FILES[move.from.col] + 'x' + dest;
    } else {
      notation = dest;
    }
    if (move.promotion) {
      notation += '=' + (PIECE_LETTERS[move.promotion] ?? '?');
    }
    return notation + suffix;
  }

  const letter = PIECE_LETTERS[piece.type] ?? '?';

  // Disambiguation: find other pieces of same type/color that can reach the same square
  const disambig = findDisambiguation(board, move, piece);

  return letter + disambig + (isCapture ? 'x' : '') + dest + suffix;
}

function findDisambiguation(board: BoardState, move: Move, piece: Piece): string {
  const sameTypeMoves: Move[] = [];
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      if (r === move.from.row && c === move.from.col) continue;
      const p = board[r][c];
      if (p && p.type === piece.type && p.color === piece.color) {
        const legalMoves = generateLegalMoves(board, piece.color);
        for (const m of legalMoves) {
          if (
            m.from.row === r &&
            m.from.col === c &&
            m.to.row === move.to.row &&
            m.to.col === move.to.col
          ) {
            sameTypeMoves.push(m);
          }
        }
      }
    }
  }

  if (sameTypeMoves.length === 0) return '';

  const sameFile = sameTypeMoves.some((m) => m.from.col === move.from.col);
  const sameRank = sameTypeMoves.some((m) => m.from.row === move.from.row);

  if (!sameFile) return FILES[move.from.col];
  if (!sameRank) return RANKS[move.from.row];
  return FILES[move.from.col] + RANKS[move.from.row];
}
