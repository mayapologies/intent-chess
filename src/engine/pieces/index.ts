import type { MoveGenerator, PieceType } from '../types';
import { king } from './king';
import { queen } from './queen';
import { rook } from './rook';
import { bishop } from './bishop';
import { knight } from './knight';
import { pawn } from './pawn';

export const pieceMovers: Record<PieceType, MoveGenerator> = {
  king,
  queen,
  rook,
  bishop,
  knight,
  pawn,
};
