import type { Move } from "../types";

interface Props {
  board: number[][];
  lastMove?: Move | null;
  disabled?: boolean;
  onCellClick?: (x: number, y: number) => void;
}

const labels = "ABCDEFGHIJKLMNO".split("");

export default function Board({
  board,
  lastMove,
  disabled = false,
  onCellClick,
}: Props) {
  return (
    <div className="board-wrapper">
      <div className="board-top">
        <span className="corner" />
        <div className="board-labels top">
          {labels.map((label) => (
            <span key={label}>{label}</span>
          ))}
        </div>
      </div>
      <div className="board-row">
        <div className="board-labels left">
          {board.map((_, idx) => (
            <span key={idx}>{idx + 1}</span>
          ))}
        </div>
        <div className="board-grid">
          {board.map((row, y) =>
            row.map((cell, x) => {
              const isLast = lastMove && lastMove.x === x && lastMove.y === y;
              return (
                <button
                  key={`${x}-${y}`}
                  className={`board-cell ${isLast ? "last-move" : ""}`}
                  onClick={() => onCellClick?.(x, y)}
                  disabled={disabled || cell !== 0}
                  aria-label={`Cell ${labels[x]}${y + 1}`}
                >
                  <span
                    className={`stone ${
                      cell === 1 ? "stone-human" : cell === 2 ? "stone-ai" : ""
                    }`}
                  />
                  {isLast && <span className="pulse" />}
                </button>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
