import type { BoardState, Color, Move, MoveGenerator, Position } from '../types';
import { slidingMoves } from './sliding';

const DIRECTIONS: [number, number][] = [[-1, -1], [-1, 1], [1, -1], [1, 1]];

export const bishop: MoveGenerator = {
  getMoves(board: BoardState, pos: Position, color: Color): Move[] {
    return slidingMoves(board, pos, color, DIRECTIONS);
  },
};
