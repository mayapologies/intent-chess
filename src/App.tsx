import { useRef, useState, useCallback } from 'react';
import { Board } from './Board';
import { PieceTray } from './PieceTray';
import { type BoardState, type Color, type Piece, createEmptyBoard, createStandardBoard } from './chess';
import { isInCheck as checkInCheck } from './engine';
import { useGameSimulation, type GameStatus } from './useGameSimulation';
import './App.css';

function statusLabel(status: GameStatus, turn: string, winner: string | null, drawReason: string | null): string {
  switch (status) {
    case 'idle':
      return 'Set up the board, then press Play';
    case 'playing':
      return `Playing — ${turn}'s turn`;
    case 'paused':
      return `Paused — ${turn}'s turn`;
    case 'checkmate':
      return `Checkmate! ${winner} wins`;
    case 'stalemate':
      return 'Stalemate — draw';
    case 'draw':
      return `Draw — ${drawReason}`;
  }
}

function App() {
  const [setupBoard, setSetupBoard] = useState<BoardState>(createStandardBoard);
  const [helpOpen, setHelpOpen] = useState(false);
  const draggedPiece = useRef<{ piece: Piece; fromSquare?: { row: number; col: number } } | null>(null);
  const toggleHelp = useCallback(() => setHelpOpen((v) => !v), []);

  const game = useGameSimulation(setupBoard);
  const isSimulating = game.status !== 'idle';
  const isGameOver = game.status === 'checkmate' || game.status === 'stalemate' || game.status === 'draw';

  // --- Setup handlers (disabled during simulation) ---
  function handleDragFromTray(piece: Piece) {
    draggedPiece.current = { piece };
  }

  function handleDragFromSquare(row: number, col: number) {
    const piece = setupBoard[row][col];
    if (!piece) return;
    draggedPiece.current = { piece, fromSquare: { row, col } };
  }

  function handleDropOnSquare(row: number, col: number) {
    if (!draggedPiece.current) return;
    const { piece, fromSquare } = draggedPiece.current;

    setSetupBoard((prev) => {
      const next = prev.map((r) => [...r]);
      if (fromSquare) {
        next[fromSquare.row][fromSquare.col] = null;
      }
      next[row][col] = { ...piece };
      return next;
    });

    draggedPiece.current = null;
  }

  function handleRemovePiece(row: number, col: number) {
    setSetupBoard((prev) => {
      const next = prev.map((r) => [...r]);
      next[row][col] = null;
      return next;
    });
  }

  function handleReset() {
    game.reset(setupBoard);
  }

  // The board to display: during simulation show game board, otherwise setup board
  const displayBoard = isSimulating ? game.board : setupBoard;

  const canStepBack = isSimulating && game.status !== 'playing' && game.currentMoveIndex >= 0;
  const canStepForward = isSimulating && game.status !== 'playing' && game.currentMoveIndex < game.boardSnapshots.length - 1;

  return (
    <div className="app">
      <h1>Chess Simulator</h1>
      <div className="app-layout">
        <div className="board-area">
          <Board
            board={displayBoard}
            onDropOnSquare={handleDropOnSquare}
            onDragFromSquare={handleDragFromSquare}
            onRemovePiece={handleRemovePiece}
            readOnly={isSimulating}
            lastMove={isSimulating ? game.lastMove : null}
          />
          <div className="game-status">
            {statusLabel(game.status, game.turn, game.winner, game.drawReason)}
            {isSimulating && !isGameOver && ` — Move ${game.moveNumber}`}
            {isSimulating && !isGameOver && checkInCheck(game.board, game.turn as Color) && ' — Check!'}
          </div>
          {!isSimulating && (
            <div className="help-wrapper">
              <button className="help-toggle" onClick={toggleHelp} aria-label="Setup instructions">
                ?
              </button>
              {helpOpen && (
                <div className="help-popover">
                  <ul>
                    <li>Drag pieces from the tray to place them on the board</li>
                    <li>Drag pieces between squares to move them</li>
                    <li>Right-click a piece to remove it</li>
                    <li>Use "Clear Board" to empty the board</li>
                    <li>Use "Standard Position" to set up a normal game</li>
                  </ul>
                </div>
              )}
            </div>
          )}
        </div>
        <div className="sidebar">
          {!isSimulating && <PieceTray onDragPiece={handleDragFromTray} />}

          <div className="controls">
            {!isSimulating && (
              <>
                <button onClick={() => setSetupBoard(createEmptyBoard())}>Clear Board</button>
                <button onClick={() => setSetupBoard(createStandardBoard())}>Standard Position</button>
                <button className="primary" onClick={() => game.play()}>
                  ▶ Play
                </button>
              </>
            )}

            {isSimulating && !isGameOver && (
              <>
                {game.status === 'playing' ? (
                  <button onClick={() => game.pause()}>⏸ Pause</button>
                ) : (
                  <button className="primary" onClick={() => game.play()}>
                    ▶ Resume
                  </button>
                )}
                <div className="step-buttons">
                  <button onClick={() => game.stepBack()} disabled={!canStepBack}>
                    ⏮ Back
                  </button>
                  <button onClick={() => game.step()} disabled={game.status === 'playing'}>
                    ⏭ Step
                  </button>
                  <button onClick={() => game.stepForward()} disabled={!canStepForward}>
                    ⏭ Fwd
                  </button>
                </div>
              </>
            )}

            {isSimulating && isGameOver && (
              <div className="step-buttons">
                <button onClick={() => game.stepBack()} disabled={!canStepBack}>
                  ⏮ Back
                </button>
                <button onClick={() => game.stepForward()} disabled={!canStepForward}>
                  ⏭ Fwd
                </button>
              </div>
            )}

            {isSimulating && (
              <button onClick={handleReset}>↩ Reset</button>
            )}

            {isSimulating && !isGameOver && (
              <div className="speed-control">
                <label>
                  Speed: {game.speed}ms
                  <input
                    type="range"
                    min={200}
                    max={2000}
                    step={100}
                    value={game.speed}
                    onChange={(e) => game.setSpeed(Number(e.target.value))}
                  />
                </label>
              </div>
            )}
          </div>

          {isSimulating && game.moveHistory.length > 0 && (
            <div className="move-history">
              <h3>Moves</h3>
              <div className="move-list">
                {formatMoveHistory(game.moveHistory, game.currentMoveIndex)}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}


function formatMoveHistory(
  history: { notation: string; moveNumber: number; color: string }[],
  currentMoveIndex: number
): JSX.Element[] {
  const rows: JSX.Element[] = [];
  for (let i = 0; i < history.length; i += 2) {
    const white = history[i];
    const black = history[i + 1];
    const whiteActive = i === currentMoveIndex;
    const blackActive = i + 1 === currentMoveIndex;
    rows.push(
      <div key={white.moveNumber} className="move-row">
        <span className="move-number">{white.moveNumber}.</span>
        <span className={`move-white${whiteActive ? ' move-active' : ''}`}>{white.notation}</span>
        <span className={`move-black${blackActive ? ' move-active' : ''}`}>{black?.notation ?? ''}</span>
      </div>
    );
  }
  return rows;
}

export default App;
