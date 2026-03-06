import type { BoardState, Color, GameState, Move } from './types';
import { applyMoveWithState, generateLegalMoves, isInCheck } from './moveGenerator';
import { evaluate } from './evaluator';

const DEFAULT_DEPTH = 3;
const REPETITION_PENALTY = 0.3;

function serializeBoard(board: BoardState, turn: Color): string {
  let s = '';
  for (let r = 0; r < board.length; r++) {
    for (let c = 0; c < board[r].length; c++) {
      const p = board[r][c];
      if (p) {
        s += `${p.color[0]}${p.type === 'knight' ? 'n' : p.type[0]}${r}${c}`;
      }
    }
  }
  return s + '|' + turn;
}

function minimax(
  board: BoardState,
  gameState: GameState,
  depth: number,
  alpha: number,
  beta: number,
  maximizing: boolean,
  activeColor: Color,
  positionHistory: Map<string, number>,
): number {
  const moves = generateLegalMoves(board, activeColor, gameState);

  if (depth === 0 || moves.length === 0) {
    if (moves.length === 0) {
      // Checkmate or stalemate
      if (isInCheck(board, activeColor)) {
        return maximizing ? -1000 : 1000;
      }
      return 0; // stalemate
    }
    return evaluate(board);
  }

  const nextColor = activeColor === 'white' ? 'black' : 'white';

  if (maximizing) {
    let maxEval = -Infinity;
    for (const move of moves) {
      const next = applyMoveWithState(board, move, gameState);
      const posKey = serializeBoard(next.board, nextColor);
      const posCount = positionHistory.get(posKey) ?? 0;

      let val: number;
      if (posCount >= 2) {
        // Would be threefold repetition — treat as draw
        val = 0;
      } else {
        val = minimax(next.board, next.gameState, depth - 1, alpha, beta, false, nextColor, positionHistory);
        if (posCount >= 1) {
          // Position seen before — penalize toward 0 (draw)
          val = val > 0 ? val - REPETITION_PENALTY : val + REPETITION_PENALTY;
        }
      }
      maxEval = Math.max(maxEval, val);
      alpha = Math.max(alpha, val);
      if (beta <= alpha) break;
    }
    return maxEval;
  } else {
    let minEval = Infinity;
    for (const move of moves) {
      const next = applyMoveWithState(board, move, gameState);
      const posKey = serializeBoard(next.board, nextColor);
      const posCount = positionHistory.get(posKey) ?? 0;

      let val: number;
      if (posCount >= 2) {
        val = 0;
      } else {
        val = minimax(next.board, next.gameState, depth - 1, alpha, beta, true, nextColor, positionHistory);
        if (posCount >= 1) {
          val = val > 0 ? val - REPETITION_PENALTY : val + REPETITION_PENALTY;
        }
      }
      minEval = Math.min(minEval, val);
      beta = Math.min(beta, val);
      if (beta <= alpha) break;
    }
    return minEval;
  }
}

export function getBestMove(
  board: BoardState,
  color: Color,
  depth: number = DEFAULT_DEPTH,
  gameState?: GameState,
  positionHistory?: Map<string, number>,
): Move | null {
  const moves = generateLegalMoves(board, color, gameState);
  if (moves.length === 0) return null;

  const maximizing = color === 'white';
  let bestMove = moves[0];
  let bestVal = maximizing ? -Infinity : Infinity;
  const nextColor = color === 'white' ? 'black' : 'white';
  const history = positionHistory ?? new Map<string, number>();

  // Use a default game state if none provided (all rights available, no EP)
  const state: GameState = gameState ?? {
    castlingRights: {
      whiteKingMoved: true, blackKingMoved: true,
      whiteRookAMoved: true, whiteRookHMoved: true,
      blackRookAMoved: true, blackRookHMoved: true,
    },
    enPassantTarget: null,
  };

  for (const move of moves) {
    const next = applyMoveWithState(board, move, state);
    const posKey = serializeBoard(next.board, nextColor);
    const posCount = history.get(posKey) ?? 0;

    let val: number;
    if (posCount >= 2) {
      val = 0;
    } else {
      val = minimax(next.board, next.gameState, depth - 1, -Infinity, Infinity, !maximizing, nextColor, history);
      if (posCount >= 1) {
        val = val > 0 ? val - REPETITION_PENALTY : val + REPETITION_PENALTY;
      }
    }
    if (maximizing ? val > bestVal : val < bestVal) {
      bestVal = val;
      bestMove = move;
    }
  }

  return bestMove;
}
