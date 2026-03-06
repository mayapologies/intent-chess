import { describe, it, expect } from 'vitest';
import { createEmptyBoard, createStandardBoard } from '../../chess';
import type { BoardState, GameState, Move, Position } from '../types';
import { createInitialGameState } from '../types';
import { knight } from '../pieces/knight';
import { pawn } from '../pieces/pawn';
import { bishop } from '../pieces/bishop';
import { rook } from '../pieces/rook';
import { queen } from '../pieces/queen';
import { king } from '../pieces/king';
import { generateLegalMoves, isInCheck, applyMove, applyMoveWithState } from '../moveGenerator';
import { evaluate } from '../evaluator';
import { getBestMove } from '../bot';

function place(board: BoardState, row: number, col: number, type: string, color: 'white' | 'black') {
  board[row][col] = { type: type as any, color };
}

function movesTo(moves: Move[]): string[] {
  return moves.map((m) => `${m.to.row},${m.to.col}`).sort();
}

describe('Knight', () => {
  it('generates all 8 moves from center', () => {
    const board = createEmptyBoard();
    place(board, 4, 4, 'knight', 'white');
    const moves = knight.getMoves(board, { row: 4, col: 4 }, 'white');
    expect(moves).toHaveLength(8);
  });

  it('generates 2 moves from corner', () => {
    const board = createEmptyBoard();
    place(board, 0, 0, 'knight', 'white');
    const moves = knight.getMoves(board, { row: 0, col: 0 }, 'white');
    expect(moves).toHaveLength(2);
    expect(movesTo(moves)).toEqual(['1,2', '2,1']);
  });

  it('can capture enemy but not friendly pieces', () => {
    const board = createEmptyBoard();
    place(board, 4, 4, 'knight', 'white');
    place(board, 2, 3, 'pawn', 'black'); // can capture
    place(board, 2, 5, 'pawn', 'white'); // blocked
    const moves = knight.getMoves(board, { row: 4, col: 4 }, 'white');
    expect(moves).toHaveLength(7); // 8 - 1 blocked
    expect(movesTo(moves)).toContain('2,3');
    expect(movesTo(moves)).not.toContain('2,5');
  });
});

describe('Pawn', () => {
  it('white pawn can move forward one or two from start', () => {
    const board = createEmptyBoard();
    place(board, 6, 4, 'pawn', 'white');
    const moves = pawn.getMoves(board, { row: 6, col: 4 }, 'white');
    expect(moves).toHaveLength(2);
    expect(movesTo(moves)).toContain('5,4');
    expect(movesTo(moves)).toContain('4,4');
  });

  it('black pawn can move forward one or two from start', () => {
    const board = createEmptyBoard();
    place(board, 1, 3, 'pawn', 'black');
    const moves = pawn.getMoves(board, { row: 1, col: 3 }, 'black');
    expect(moves).toHaveLength(2);
    expect(movesTo(moves)).toContain('2,3');
    expect(movesTo(moves)).toContain('3,3');
  });

  it('pawn captures diagonally', () => {
    const board = createEmptyBoard();
    place(board, 4, 4, 'pawn', 'white');
    place(board, 3, 3, 'pawn', 'black');
    place(board, 3, 5, 'pawn', 'black');
    const moves = pawn.getMoves(board, { row: 4, col: 4 }, 'white');
    expect(moves).toHaveLength(3); // 1 forward + 2 captures
  });

  it('pawn blocked by piece ahead cannot move', () => {
    const board = createEmptyBoard();
    place(board, 4, 4, 'pawn', 'white');
    place(board, 3, 4, 'pawn', 'black');
    const moves = pawn.getMoves(board, { row: 4, col: 4 }, 'white');
    expect(moves).toHaveLength(0);
  });

  it('pawn promotes on reaching last rank', () => {
    const board = createEmptyBoard();
    place(board, 1, 0, 'pawn', 'white');
    const moves = pawn.getMoves(board, { row: 1, col: 0 }, 'white');
    expect(moves).toHaveLength(4); // 4 promotion choices
    expect(moves.every((m) => m.promotion !== undefined)).toBe(true);
  });
});

describe('Sliding pieces', () => {
  it('bishop moves diagonally and is blocked', () => {
    const board = createEmptyBoard();
    place(board, 4, 4, 'bishop', 'white');
    place(board, 2, 2, 'pawn', 'white'); // blocks NW diagonal
    const moves = bishop.getMoves(board, { row: 4, col: 4 }, 'white');
    // NE: 3,5 2,6 1,7 = 3
    // SW: 5,3 6,2 7,1 = 3
    // SE: 5,5 6,6 7,7 = 3
    // NW: 3,3 (blocked at 2,2) = 1
    expect(moves).toHaveLength(10);
  });

  it('rook moves in straight lines', () => {
    const board = createEmptyBoard();
    place(board, 4, 4, 'rook', 'white');
    const moves = rook.getMoves(board, { row: 4, col: 4 }, 'white');
    // 4 up + 3 down + 4 left + 3 right = 14
    expect(moves).toHaveLength(14);
  });

  it('queen combines rook and bishop moves', () => {
    const board = createEmptyBoard();
    place(board, 4, 4, 'queen', 'white');
    const moves = queen.getMoves(board, { row: 4, col: 4 }, 'white');
    // 14 (rook) + 13 (bishop) = 27
    expect(moves).toHaveLength(27);
  });
});

describe('King', () => {
  it('generates up to 8 moves from center', () => {
    const board = createEmptyBoard();
    place(board, 4, 4, 'king', 'white');
    const moves = king.getMoves(board, { row: 4, col: 4 }, 'white');
    expect(moves).toHaveLength(8);
  });
});

describe('Legal move generation', () => {
  it('standard opening position has 20 moves for white', () => {
    const board = createStandardBoard();
    const moves = generateLegalMoves(board, 'white');
    expect(moves).toHaveLength(20);
  });

  it('detects check', () => {
    const board = createEmptyBoard();
    place(board, 0, 4, 'king', 'black');
    place(board, 7, 4, 'rook', 'white');
    expect(isInCheck(board, 'black')).toBe(true);
    expect(isInCheck(board, 'white')).toBe(false);
  });

  it('filters moves that leave king in check', () => {
    const board = createEmptyBoard();
    place(board, 0, 0, 'king', 'white');
    place(board, 1, 1, 'bishop', 'white'); // pinned by black queen
    place(board, 7, 7, 'queen', 'black');
    const moves = generateLegalMoves(board, 'white');
    // Bishop is pinned - cannot move off the diagonal
    const bishopMoves = moves.filter((m) => m.from.row === 1 && m.from.col === 1);
    // Bishop can only move along the a1-h8 diagonal (toward enemy queen or stay on diagonal)
    for (const m of bishopMoves) {
      expect(m.to.row).toBe(m.to.col); // must stay on diagonal
    }
  });
});

describe('Evaluator', () => {
  it('standard starting position evaluates to ~0', () => {
    const board = createStandardBoard();
    const score = evaluate(board);
    expect(Math.abs(score)).toBeLessThan(1);
  });

  it('white up a queen evaluates positive', () => {
    const board = createStandardBoard();
    board[0][3] = null; // remove black queen
    const score = evaluate(board);
    expect(score).toBeGreaterThan(8);
  });
});

describe('Bot', () => {
  it('returns a legal move from standard position', () => {
    const board = createStandardBoard();
    const move = getBestMove(board, 'white', 2);
    expect(move).not.toBeNull();
    const legal = generateLegalMoves(board, 'white');
    expect(legal.some((m) =>
      m.from.row === move!.from.row &&
      m.from.col === move!.from.col &&
      m.to.row === move!.to.row &&
      m.to.col === move!.to.col
    )).toBe(true);
  });

  it('captures a free queen', () => {
    const board = createEmptyBoard();
    place(board, 4, 4, 'king', 'white');
    place(board, 4, 3, 'rook', 'white');
    place(board, 4, 2, 'queen', 'black');
    place(board, 0, 0, 'king', 'black');
    const move = getBestMove(board, 'white', 3);
    expect(move).not.toBeNull();
    // Rook should capture the queen
    expect(move!.to.row).toBe(4);
    expect(move!.to.col).toBe(2);
  });
});

describe('Castling', () => {
  function castlingState(overrides?: Partial<GameState['castlingRights']>): GameState {
    return {
      castlingRights: {
        whiteKingMoved: false,
        blackKingMoved: false,
        whiteRookAMoved: false,
        whiteRookHMoved: false,
        blackRookAMoved: false,
        blackRookHMoved: false,
        ...overrides,
      },
      enPassantTarget: null,
    };
  }

  it('white can castle kingside when path is clear', () => {
    const board = createEmptyBoard();
    place(board, 7, 4, 'king', 'white');
    place(board, 7, 7, 'rook', 'white');
    place(board, 0, 4, 'king', 'black');
    const gs = castlingState();
    const moves = generateLegalMoves(board, 'white', gs);
    // King should have a move to g1 (col 6)
    expect(moves.some((m) => m.from.row === 7 && m.from.col === 4 && m.to.row === 7 && m.to.col === 6)).toBe(true);
  });

  it('white can castle queenside when path is clear', () => {
    const board = createEmptyBoard();
    place(board, 7, 4, 'king', 'white');
    place(board, 7, 0, 'rook', 'white');
    place(board, 0, 4, 'king', 'black');
    const gs = castlingState();
    const moves = generateLegalMoves(board, 'white', gs);
    // King should have a move to c1 (col 2)
    expect(moves.some((m) => m.from.row === 7 && m.from.col === 4 && m.to.row === 7 && m.to.col === 2)).toBe(true);
  });

  it('castling moves the rook correctly', () => {
    const board = createEmptyBoard();
    place(board, 7, 4, 'king', 'white');
    place(board, 7, 7, 'rook', 'white');
    place(board, 0, 4, 'king', 'black');
    const gs = castlingState();
    const castleMove: Move = { from: { row: 7, col: 4 }, to: { row: 7, col: 6 } };
    const newBoard = applyMove(board, castleMove, gs);
    // King on g1, rook on f1
    expect(newBoard[7][6]?.type).toBe('king');
    expect(newBoard[7][5]?.type).toBe('rook');
    expect(newBoard[7][4]).toBeNull();
    expect(newBoard[7][7]).toBeNull();
  });

  it('castling blocked by pieces in the way', () => {
    const board = createEmptyBoard();
    place(board, 7, 4, 'king', 'white');
    place(board, 7, 7, 'rook', 'white');
    place(board, 7, 5, 'bishop', 'white'); // blocking f1
    place(board, 0, 4, 'king', 'black');
    const gs = castlingState();
    const moves = generateLegalMoves(board, 'white', gs);
    // Should NOT have castling move
    expect(moves.some((m) => m.from.row === 7 && m.from.col === 4 && m.to.col === 6)).toBe(false);
  });

  it('castling blocked when king passes through attacked square', () => {
    const board = createEmptyBoard();
    place(board, 7, 4, 'king', 'white');
    place(board, 7, 7, 'rook', 'white');
    place(board, 0, 4, 'king', 'black');
    place(board, 0, 5, 'rook', 'black'); // attacks f1
    const gs = castlingState();
    const moves = generateLegalMoves(board, 'white', gs);
    expect(moves.some((m) => m.from.row === 7 && m.from.col === 4 && m.to.col === 6)).toBe(false);
  });

  it('castling blocked when king is in check', () => {
    const board = createEmptyBoard();
    place(board, 7, 4, 'king', 'white');
    place(board, 7, 7, 'rook', 'white');
    place(board, 0, 4, 'rook', 'black'); // checking the king on e-file
    place(board, 0, 0, 'king', 'black');
    const gs = castlingState();
    const moves = generateLegalMoves(board, 'white', gs);
    expect(moves.some((m) => m.from.row === 7 && m.from.col === 4 && m.to.col === 6)).toBe(false);
  });

  it('castling not allowed after king has moved', () => {
    const board = createEmptyBoard();
    place(board, 7, 4, 'king', 'white');
    place(board, 7, 7, 'rook', 'white');
    place(board, 0, 4, 'king', 'black');
    const gs = castlingState({ whiteKingMoved: true });
    const moves = generateLegalMoves(board, 'white', gs);
    expect(moves.some((m) => m.from.row === 7 && m.from.col === 4 && m.to.col === 6)).toBe(false);
  });
});

describe('En passant', () => {
  it('white can capture en passant after black double push', () => {
    const board = createEmptyBoard();
    place(board, 3, 4, 'pawn', 'white'); // white pawn on e5
    place(board, 3, 5, 'pawn', 'black'); // black pawn just double-pushed to f5
    place(board, 7, 4, 'king', 'white');
    place(board, 0, 4, 'king', 'black');
    const gs: GameState = {
      castlingRights: {
        whiteKingMoved: true, blackKingMoved: true,
        whiteRookAMoved: true, whiteRookHMoved: true,
        blackRookAMoved: true, blackRookHMoved: true,
      },
      enPassantTarget: { row: 2, col: 5 }, // f6 is the EP target
    };
    const moves = generateLegalMoves(board, 'white', gs);
    // White pawn should be able to capture on f6
    expect(moves.some((m) => m.from.row === 3 && m.from.col === 4 && m.to.row === 2 && m.to.col === 5)).toBe(true);
  });

  it('en passant removes the captured pawn', () => {
    const board = createEmptyBoard();
    place(board, 3, 4, 'pawn', 'white');
    place(board, 3, 5, 'pawn', 'black');
    place(board, 7, 4, 'king', 'white');
    place(board, 0, 4, 'king', 'black');
    const gs: GameState = {
      castlingRights: {
        whiteKingMoved: true, blackKingMoved: true,
        whiteRookAMoved: true, whiteRookHMoved: true,
        blackRookAMoved: true, blackRookHMoved: true,
      },
      enPassantTarget: { row: 2, col: 5 },
    };
    const epMove: Move = { from: { row: 3, col: 4 }, to: { row: 2, col: 5 } };
    const newBoard = applyMove(board, epMove, gs);
    // White pawn on f6, black pawn on f5 is gone
    expect(newBoard[2][5]?.type).toBe('pawn');
    expect(newBoard[2][5]?.color).toBe('white');
    expect(newBoard[3][5]).toBeNull(); // captured pawn removed
    expect(newBoard[3][4]).toBeNull(); // original square empty
  });

  it('en passant is only available on the next move', () => {
    const board = createEmptyBoard();
    place(board, 3, 4, 'pawn', 'white');
    place(board, 3, 5, 'pawn', 'black');
    place(board, 7, 4, 'king', 'white');
    place(board, 0, 4, 'king', 'black');
    // No en passant target — the opportunity has passed
    const gs: GameState = {
      castlingRights: {
        whiteKingMoved: true, blackKingMoved: true,
        whiteRookAMoved: true, whiteRookHMoved: true,
        blackRookAMoved: true, blackRookHMoved: true,
      },
      enPassantTarget: null,
    };
    const moves = generateLegalMoves(board, 'white', gs);
    // White pawn should NOT be able to capture on f6
    expect(moves.some((m) => m.from.row === 3 && m.from.col === 4 && m.to.row === 2 && m.to.col === 5)).toBe(false);
  });

  it('double pawn push sets en passant target', () => {
    const board = createEmptyBoard();
    place(board, 6, 4, 'pawn', 'white');
    place(board, 7, 4, 'king', 'white');
    place(board, 0, 4, 'king', 'black');
    const gs = createInitialGameState();
    const doublePush: Move = { from: { row: 6, col: 4 }, to: { row: 4, col: 4 } };
    const result = applyMoveWithState(board, doublePush, gs);
    expect(result.gameState.enPassantTarget).toEqual({ row: 5, col: 4 });
  });
});
