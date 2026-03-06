import type { BoardState, Color, GameState, Move, MoveGenerator, Position } from '../types';

export const pawn: MoveGenerator = {
  getMoves(board: BoardState, pos: Position, color: Color, gameState?: GameState): Move[] {
    const moves: Move[] = [];
    const dir = color === 'white' ? -1 : 1;
    const startRow = color === 'white' ? 6 : 1;
    const promoRow = color === 'white' ? 0 : 7;

    const ahead = pos.row + dir;
    // Single push
    if (ahead >= 0 && ahead <= 7 && !board[ahead][pos.col]) {
      if (ahead === promoRow) {
        for (const p of ['queen', 'rook', 'bishop', 'knight'] as const) {
          moves.push({ from: pos, to: { row: ahead, col: pos.col }, promotion: p });
        }
      } else {
        moves.push({ from: pos, to: { row: ahead, col: pos.col } });
      }

      // Double push from start
      const twoAhead = pos.row + dir * 2;
      if (pos.row === startRow && !board[twoAhead][pos.col]) {
        moves.push({ from: pos, to: { row: twoAhead, col: pos.col } });
      }
    }

    // Captures
    for (const dc of [-1, 1]) {
      const c = pos.col + dc;
      if (c < 0 || c > 7 || ahead < 0 || ahead > 7) continue;
      const target = board[ahead][c];
      if (target && target.color !== color) {
        if (ahead === promoRow) {
          for (const p of ['queen', 'rook', 'bishop', 'knight'] as const) {
            moves.push({ from: pos, to: { row: ahead, col: c }, promotion: p });
          }
        } else {
          moves.push({ from: pos, to: { row: ahead, col: c } });
        }
      }

      // En passant capture
      if (gameState?.enPassantTarget &&
          gameState.enPassantTarget.row === ahead &&
          gameState.enPassantTarget.col === c) {
        moves.push({ from: pos, to: { row: ahead, col: c } });
      }
    }

    return moves;
  },
};
