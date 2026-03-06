export type Color = 'white' | 'black';

export type PieceType = 'king' | 'queen' | 'rook' | 'bishop' | 'knight' | 'pawn';

export interface Piece {
  type: PieceType;
  color: Color;
}

export type BoardState = (Piece | null)[][];

export const PIECE_SYMBOLS: Record<Color, Record<PieceType, string>> = {
  white: { king: '♔', queen: '♕', rook: '♖', bishop: '♗', knight: '♘', pawn: '♙' },
  black: { king: '♚', queen: '♛', rook: '♜', bishop: '♝', knight: '♞', pawn: '♟' },
};

export const ALL_PIECES: Piece[] = [
  { type: 'king', color: 'white' },
  { type: 'queen', color: 'white' },
  { type: 'rook', color: 'white' },
  { type: 'bishop', color: 'white' },
  { type: 'knight', color: 'white' },
  { type: 'pawn', color: 'white' },
  { type: 'king', color: 'black' },
  { type: 'queen', color: 'black' },
  { type: 'rook', color: 'black' },
  { type: 'bishop', color: 'black' },
  { type: 'knight', color: 'black' },
  { type: 'pawn', color: 'black' },
];

export function createEmptyBoard(): BoardState {
  return Array.from({ length: 8 }, () => Array(8).fill(null));
}

export function createStandardBoard(): BoardState {
  const board = createEmptyBoard();
  const backRank: PieceType[] = ['rook', 'knight', 'bishop', 'queen', 'king', 'bishop', 'knight', 'rook'];

  for (let col = 0; col < 8; col++) {
    board[0][col] = { type: backRank[col], color: 'black' };
    board[1][col] = { type: 'pawn', color: 'black' };
    board[6][col] = { type: 'pawn', color: 'white' };
    board[7][col] = { type: backRank[col], color: 'white' };
  }

  return board;
}

export function getPieceSymbol(piece: Piece): string {
  return PIECE_SYMBOLS[piece.color][piece.type];
}
