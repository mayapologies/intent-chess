import { useCallback, useEffect, useRef, useState } from 'react';
import type { BoardState, Color } from './chess';
import type { GameState, Move } from './engine';
import { applyMoveWithState, createInitialGameState, generateLegalMoves, getBestMove, isInCheck } from './engine';
import { moveToAlgebraic } from './notation';

export type GameStatus = 'idle' | 'playing' | 'paused' | 'checkmate' | 'stalemate' | 'draw';

export interface MoveRecord {
  notation: string;
  moveNumber: number;
  color: Color;
}

export interface GameSimulation {
  board: BoardState;
  status: GameStatus;
  turn: Color;
  moveNumber: number;
  moveHistory: MoveRecord[];
  lastMove: Move | null;
  winner: Color | null;
  drawReason: string | null;
  speed: number;
  currentMoveIndex: number;
  boardSnapshots: BoardState[];
  setSpeed: (ms: number) => void;
  play: () => void;
  pause: () => void;
  step: () => void;
  stepBack: () => void;
  stepForward: () => void;
  reset: (newBoard: BoardState) => void;
}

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

export function useGameSimulation(initialBoard: BoardState): GameSimulation {
  const [board, setBoard] = useState<BoardState>(initialBoard);
  const [status, setStatus] = useState<GameStatus>('idle');
  const [turn, setTurn] = useState<Color>('white');
  const [moveNumber, setMoveNumber] = useState(1);
  const [moveHistory, setMoveHistory] = useState<MoveRecord[]>([]);
  const [lastMove, setLastMove] = useState<Move | null>(null);
  const [winner, setWinner] = useState<Color | null>(null);
  const [drawReason, setDrawReason] = useState<string | null>(null);
  const [speed, setSpeed] = useState(600);
  const [currentMoveIndex, setCurrentMoveIndex] = useState(-1);
  const [boardSnapshots, setBoardSnapshots] = useState<BoardState[]>([]);

  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const boardRef = useRef(board);
  const turnRef = useRef(turn);
  const moveNumberRef = useRef(moveNumber);
  const statusRef = useRef(status);
  const speedRef = useRef(speed);
  const initialBoardRef = useRef(initialBoard);
  const positionHistoryRef = useRef<Map<string, number>>(new Map());
  const halfmoveClockRef = useRef(0);
  const currentMoveIndexRef = useRef(currentMoveIndex);
  const boardSnapshotsRef = useRef(boardSnapshots);
  const moveHistoryRef = useRef(moveHistory);
  const gameStateRef = useRef<GameState>(createInitialGameState());

  boardRef.current = board;
  turnRef.current = turn;
  moveNumberRef.current = moveNumber;
  statusRef.current = status;
  speedRef.current = speed;
  initialBoardRef.current = initialBoard;
  currentMoveIndexRef.current = currentMoveIndex;
  boardSnapshotsRef.current = boardSnapshots;
  moveHistoryRef.current = moveHistory;

  const executeMove = useCallback(() => {
    const currentBoard = boardRef.current;
    const currentTurn = turnRef.current;
    const currentMoveNumber = moveNumberRef.current;
    const currentGameState = gameStateRef.current;

    const legalMoves = generateLegalMoves(currentBoard, currentTurn, currentGameState);

    if (legalMoves.length === 0) {
      if (isInCheck(currentBoard, currentTurn)) {
        const winnerColor = currentTurn === 'white' ? 'black' : 'white';
        setStatus('checkmate');
        setWinner(winnerColor);
      } else {
        setStatus('stalemate');
      }
      return;
    }

    const move = getBestMove(currentBoard, currentTurn, undefined, currentGameState, positionHistoryRef.current);
    if (!move) {
      setStatus('stalemate');
      return;
    }

    const { board: newBoard, gameState: newGameState } = applyMoveWithState(currentBoard, move, currentGameState);
    gameStateRef.current = newGameState;

    const notation = moveToAlgebraic(currentBoard, move, newBoard);

    // Track halfmove clock for 50-move rule
    const movedPiece = currentBoard[move.from.row][move.from.col];
    const isCapture = currentBoard[move.to.row][move.to.col] !== null;
    const isPawnMove = movedPiece?.type === 'pawn';

    if (isCapture || isPawnMove) {
      halfmoveClockRef.current = 0;
    } else {
      halfmoveClockRef.current += 1;
    }

    // Check 50-move rule (100 halfmoves)
    if (halfmoveClockRef.current >= 100) {
      setBoard(newBoard);
      setLastMove(move);
      setStatus('draw');
      setDrawReason('50-move rule');
      const record: MoveRecord = { notation, moveNumber: currentMoveNumber, color: currentTurn };
      setMoveHistory((prev) => {
        const next = [...prev, record];
        moveHistoryRef.current = next;
        return next;
      });
      setBoardSnapshots((prev) => {
        const next = [...prev, newBoard];
        boardSnapshotsRef.current = next;
        setCurrentMoveIndex(next.length - 1);
        currentMoveIndexRef.current = next.length - 1;
        return next;
      });
      return;
    }

    // Check threefold repetition
    const nextTurn = currentTurn === 'white' ? 'black' : 'white';
    const posKey = serializeBoard(newBoard, nextTurn);
    const posCount = (positionHistoryRef.current.get(posKey) ?? 0) + 1;
    positionHistoryRef.current.set(posKey, posCount);

    const record: MoveRecord = {
      notation,
      moveNumber: currentMoveNumber,
      color: currentTurn,
    };

    setBoard(newBoard);
    setLastMove(move);
    setMoveHistory((prev) => {
      const next = [...prev, record];
      moveHistoryRef.current = next;
      return next;
    });
    setBoardSnapshots((prev) => {
      const next = [...prev, newBoard];
      boardSnapshotsRef.current = next;
      setCurrentMoveIndex(next.length - 1);
      currentMoveIndexRef.current = next.length - 1;
      return next;
    });

    setTurn(nextTurn);
    if (currentTurn === 'black') {
      setMoveNumber((n) => n + 1);
    }

    if (posCount >= 3) {
      setStatus('draw');
      setDrawReason('threefold repetition');
      return;
    }
  }, []);

  const scheduleNext = useCallback(() => {
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => {
      if (statusRef.current === 'playing') {
        executeMove();
        scheduleNext();
      }
    }, speedRef.current);
  }, [executeMove]);

  const play = useCallback(() => {
    if (status === 'checkmate' || status === 'stalemate' || status === 'draw') return;
    if (status === 'idle') {
      // Reset game state to current setupBoard when starting
      const freshBoard = initialBoardRef.current;
      setBoard(freshBoard);
      setTurn('white');
      setMoveNumber(1);
      setMoveHistory([]);
      setLastMove(null);
      setWinner(null);
      setDrawReason(null);
      setCurrentMoveIndex(-1);
      setBoardSnapshots([]);
      positionHistoryRef.current = new Map();
      halfmoveClockRef.current = 0;
      gameStateRef.current = createInitialGameState();
      boardRef.current = freshBoard;
      turnRef.current = 'white';
      moveNumberRef.current = 1;
      moveHistoryRef.current = [];
      boardSnapshotsRef.current = [];
      currentMoveIndexRef.current = -1;

      // Record initial position
      const posKey = serializeBoard(freshBoard, 'white');
      positionHistoryRef.current.set(posKey, 1);
    }
    // When resuming from paused, jump to latest move
    if (status === 'paused') {
      const snaps = boardSnapshotsRef.current;
      if (snaps.length > 0) {
        setBoard(snaps[snaps.length - 1]);
        setCurrentMoveIndex(snaps.length - 1);
        currentMoveIndexRef.current = snaps.length - 1;
        boardRef.current = snaps[snaps.length - 1];
      }
    }
    setStatus('playing');
  }, [status]);

  const pause = useCallback(() => {
    if (status === 'playing') {
      setStatus('paused');
      if (timerRef.current) {
        clearTimeout(timerRef.current);
        timerRef.current = null;
      }
    }
  }, [status]);

  const step = useCallback(() => {
    if (status === 'checkmate' || status === 'stalemate' || status === 'draw') return;
    if (status === 'playing') return;
    // If browsing history, jump to latest before stepping
    const snaps = boardSnapshotsRef.current;
    if (snaps.length > 0 && currentMoveIndexRef.current < snaps.length - 1) {
      setBoard(snaps[snaps.length - 1]);
      setCurrentMoveIndex(snaps.length - 1);
      currentMoveIndexRef.current = snaps.length - 1;
      boardRef.current = snaps[snaps.length - 1];
    }
    executeMove();
  }, [status, executeMove]);

  const stepBack = useCallback(() => {
    if (status === 'playing') return;
    const idx = currentMoveIndexRef.current;
    if (idx > 0) {
      const newIdx = idx - 1;
      setCurrentMoveIndex(newIdx);
      currentMoveIndexRef.current = newIdx;
      setBoard(boardSnapshotsRef.current[newIdx]);
    } else if (idx === 0) {
      // Go back to initial position (before any moves)
      setCurrentMoveIndex(-1);
      currentMoveIndexRef.current = -1;
      setBoard(initialBoardRef.current);
    }
  }, [status]);

  const stepForward = useCallback(() => {
    if (status === 'playing') return;
    const idx = currentMoveIndexRef.current;
    const snaps = boardSnapshotsRef.current;
    if (idx < snaps.length - 1) {
      const newIdx = idx + 1;
      setCurrentMoveIndex(newIdx);
      currentMoveIndexRef.current = newIdx;
      setBoard(snaps[newIdx]);
    }
  }, [status]);

  const reset = useCallback((newBoard: BoardState) => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    setBoard(newBoard);
    setStatus('idle');
    setTurn('white');
    setMoveNumber(1);
    setMoveHistory([]);
    setLastMove(null);
    setWinner(null);
    setDrawReason(null);
    setCurrentMoveIndex(-1);
    setBoardSnapshots([]);
    positionHistoryRef.current = new Map();
    halfmoveClockRef.current = 0;
    gameStateRef.current = createInitialGameState();
  }, []);

  // Start/stop the timer when status changes to playing
  useEffect(() => {
    if (status === 'playing') {
      executeMove();
      scheduleNext();
    }
    return () => {
      if (timerRef.current) {
        clearTimeout(timerRef.current);
        timerRef.current = null;
      }
    };
  }, [status, scheduleNext, executeMove]);

  return {
    board,
    status,
    turn,
    moveNumber,
    moveHistory,
    lastMove,
    winner,
    drawReason,
    speed,
    currentMoveIndex,
    boardSnapshots,
    setSpeed,
    play,
    pause,
    step,
    stepBack,
    stepForward,
    reset,
  };
}
