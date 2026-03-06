# Chess Board Simulator

A web-based chess simulator where you set up any board position via drag-and-drop, then watch two bots play it out move-by-move with animated moves.

## Features

- **Board setup**: Drag-and-drop pieces from a tray with all 12 piece types. Clear the board or load the standard starting position.
- **Custom engine**: Minimax search with alpha-beta pruning (depth 3), no external chess libraries.
- **Plugin-friendly design**: Piece behavior defined through a `MoveGenerator` interface for future custom piece types.
- **Full rules support**: Castling (kingside + queenside), en passant, and draw detection (threefold repetition, 50-move rule).
- **Bot-vs-bot playback**: Play, pause, step forward/back, and adjust game speed.
- **Move history**: Scrollable move list with current move highlighting.
- **Repetition avoidance**: Bots penalize repeated positions to keep games progressing.

## Getting Started

```sh
npm install
npm run dev
```

## Scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | Start development server |
| `npm run build` | Production build |
| `npm test` | Run unit tests |

## Tech Stack

Vite + React + TypeScript
