import { ALL_PIECES, type Piece, getPieceSymbol } from './chess';
import './PieceTray.css';

interface PieceTrayProps {
  onDragPiece: (piece: Piece) => void;
}

export function PieceTray({ onDragPiece }: PieceTrayProps) {
  return (
    <div className="piece-tray">
      <h3>Pieces</h3>
      <div className="tray-pieces">
        {ALL_PIECES.map((piece) => (
          <span
            key={`${piece.color}-${piece.type}`}
            className="tray-piece"
            draggable
            onDragStart={() => onDragPiece(piece)}
          >
            {getPieceSymbol(piece)}
          </span>
        ))}
      </div>
    </div>
  );
}
