import type { BoardState, Color, Piece } from '../chess';

export type Position = { row: number; col: number };

export type Move = {
  from: Position;
  to: Position;
  promotion?: PieceType;
};

export type PieceType = 'king' | 'queen' | 'rook' | 'bishop' | 'knight' | 'pawn';

export interface CastlingRights {
  whiteKingMoved: boolean;
  blackKingMoved: boolean;
  whiteRookAMoved: boolean; // a1 rook (queenside)
  whiteRookHMoved: boolean; // h1 rook (kingside)
  blackRookAMoved: boolean; // a8 rook (queenside)
  blackRookHMoved: boolean; // h8 rook (kingside)
}

export interface GameState {
  castlingRights: CastlingRights;
  enPassantTarget: Position | null; // square where en passant capture can happen
}

export function createInitialGameState(): GameState {
  return {
    castlingRights: {
      whiteKingMoved: false,
      blackKingMoved: false,
      whiteRookAMoved: false,
      whiteRookHMoved: false,
      blackRookAMoved: false,
      blackRookHMoved: false,
    },
    enPassantTarget: null,
  };
}

export interface MoveGenerator {
  getMoves(board: BoardState, pos: Position, color: Color, gameState?: GameState): Move[];
}

export type { BoardState, Color, Piece };
