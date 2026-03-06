import type { BoardState } from './chess';
import { getPieceSymbol } from './chess';
import type { Move } from './engine';
import './Board.css';

interface BoardProps {
  board: BoardState;
  onDropOnSquare: (row: number, col: number) => void;
  onDragFromSquare: (row: number, col: number) => void;
  onRemovePiece: (row: number, col: number) => void;
  readOnly?: boolean;
  lastMove?: Move | null;
}

export function Board({
  board,
  onDropOnSquare,
  onDragFromSquare,
  onRemovePiece,
  readOnly = false,
  lastMove,
}: BoardProps) {
  return (
    <div className="board">
      {board.map((rowArr, row) =>
        rowArr.map((piece, col) => {
          const isLight = (row + col) % 2 === 0;
          const isFrom = lastMove?.from.row === row && lastMove?.from.col === col;
          const isTo = lastMove?.to.row === row && lastMove?.to.col === col;
          const highlight = isFrom || isTo;

          const classes = [
            'square',
            isLight ? 'light' : 'dark',
            highlight ? 'highlight' : '',
          ]
            .filter(Boolean)
            .join(' ');

          return (
            <div
              key={`${row}-${col}`}
              className={classes}
              onDragOver={readOnly ? undefined : (e) => e.preventDefault()}
              onDrop={
                readOnly
                  ? undefined
                  : (e) => {
                      e.preventDefault();
                      onDropOnSquare(row, col);
                    }
              }
              onContextMenu={
                readOnly
                  ? (e) => e.preventDefault()
                  : (e) => {
                      e.preventDefault();
                      onRemovePiece(row, col);
                    }
              }
            >
              {piece && (
                <span
                  className="piece"
                  draggable={!readOnly}
                  onDragStart={readOnly ? undefined : () => onDragFromSquare(row, col)}
                >
                  {getPieceSymbol(piece)}
                </span>
              )}
            </div>
          );
        })
      )}
    </div>
  );
}
