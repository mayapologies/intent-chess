import type { BoardState, Color, Move, Position } from '../types';

export function slidingMoves(
  board: BoardState,
  pos: Position,
  color: Color,
  directions: [number, number][],
): Move[] {
  const moves: Move[] = [];
  for (const [dr, dc] of directions) {
    let r = pos.row + dr;
    let c = pos.col + dc;
    while (r >= 0 && r <= 7 && c >= 0 && c <= 7) {
      const target = board[r][c];
      if (target) {
        if (target.color !== color) {
          moves.push({ from: pos, to: { row: r, col: c } });
        }
        break;
      }
      moves.push({ from: pos, to: { row: r, col: c } });
      r += dr;
      c += dc;
    }
  }
  return moves;
}
