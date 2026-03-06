import type { BoardState, Color, Move, MoveGenerator, Position } from '../types';

const OFFSETS = [
  [-1, -1], [-1, 0], [-1, 1],
  [0, -1],           [0, 1],
  [1, -1],  [1, 0],  [1, 1],
];

export const king: MoveGenerator = {
  getMoves(board: BoardState, pos: Position, color: Color): Move[] {
    const moves: Move[] = [];
    for (const [dr, dc] of OFFSETS) {
      const r = pos.row + dr;
      const c = pos.col + dc;
      if (r < 0 || r > 7 || c < 0 || c > 7) continue;
      const target = board[r][c];
      if (!target || target.color !== color) {
        moves.push({ from: pos, to: { row: r, col: c } });
      }
    }
    return moves;
  },
};
