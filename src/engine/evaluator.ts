import type { BoardState, PieceType } from './types';

const PIECE_VALUES: Record<PieceType, number> = {
  pawn: 1,
  knight: 3,
  bishop: 3,
  rook: 5,
  queen: 9,
  king: 0,
};

// Bonus for pieces on the center 4 squares (d4,d5,e4,e5) and inner ring
const CENTER_BONUS = 0.3;
const INNER_RING_BONUS = 0.1;

function isCenter(r: number, c: number): boolean {
  return r >= 3 && r <= 4 && c >= 3 && c <= 4;
}

function isInnerRing(r: number, c: number): boolean {
  return r >= 2 && r <= 5 && c >= 2 && c <= 5;
}

/** Evaluate from white's perspective. Positive = white advantage. */
export function evaluate(board: BoardState): number {
  let score = 0;
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const p = board[r][c];
      if (!p) continue;
      const sign = p.color === 'white' ? 1 : -1;
      let value = PIECE_VALUES[p.type];
      if (p.type !== 'king') {
        if (isCenter(r, c)) value += CENTER_BONUS;
        else if (isInnerRing(r, c)) value += INNER_RING_BONUS;
      }
      score += sign * value;
    }
  }
  return score;
}
