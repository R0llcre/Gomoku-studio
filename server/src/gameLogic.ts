import { BOARD_SIZE, Cell, Player } from "./types";

export const playerToCell: Record<Player, Cell> = {
  human: 1,
  ai: 2,
};

export function createEmptyBoard(): Cell[][] {
  return Array.from({ length: BOARD_SIZE }, () =>
    Array.from({ length: BOARD_SIZE }, () => 0 as Cell)
  );
}

export function cloneBoard(board: Cell[][]): Cell[][] {
  return board.map((row) => [...row]);
}

export function isInsideBoard(x: number, y: number): boolean {
  return x >= 0 && x < BOARD_SIZE && y >= 0 && y < BOARD_SIZE;
}

export function isCellEmpty(board: Cell[][], x: number, y: number): boolean {
  return isInsideBoard(x, y) && board[y][x] === 0;
}

export function applyMove(
  board: Cell[][],
  x: number,
  y: number,
  player: Player
): Cell[][] {
  if (!isCellEmpty(board, x, y)) {
    throw new Error("Cell is not empty");
  }
  const next = cloneBoard(board);
  next[y][x] = playerToCell[player];
  return next;
}

function countInDirection(
  board: Cell[][],
  x: number,
  y: number,
  dx: number,
  dy: number,
  value: Cell
): number {
  let count = 0;
  let cx = x + dx;
  let cy = y + dy;
  while (isInsideBoard(cx, cy) && board[cy][cx] === value) {
    count += 1;
    cx += dx;
    cy += dy;
  }
  return count;
}

export function hasFiveInRow(
  board: Cell[][],
  x: number,
  y: number,
  player: Player
): boolean {
  const value = playerToCell[player];
  const directions: Array<[number, number]> = [
    [1, 0],
    [0, 1],
    [1, 1],
    [1, -1],
  ];
  return directions.some(([dx, dy]) => {
    const total =
      1 +
      countInDirection(board, x, y, dx, dy, value) +
      countInDirection(board, x, y, -dx, -dy, value);
    return total >= 5;
  });
}

export function isDraw(board: Cell[][]): boolean {
  return board.every((row) => row.every((cell) => cell !== 0));
}

export function boardToString(board: Cell[][]): string {
  return JSON.stringify(board);
}

export function boardFromString(serialized: string): Cell[][] {
  return JSON.parse(serialized) as Cell[][];
}

export function countPieces(board: Cell[][]): number {
  return board.reduce(
    (sum, row) => sum + row.filter((cell) => cell !== 0).length,
    0
  );
}

export function getEmptyCells(board: Cell[][]): Array<{ x: number; y: number }> {
  const cells: Array<{ x: number; y: number }> = [];
  for (let y = 0; y < BOARD_SIZE; y += 1) {
    for (let x = 0; x < BOARD_SIZE; x += 1) {
      if (board[y][x] === 0) {
        cells.push({ x, y });
      }
    }
  }
  return cells;
}

export function getNeighboringEmptyCells(
  board: Cell[][],
  radius = 2
): Array<{ x: number; y: number }> {
  const targets = new Set<string>();
  for (let y = 0; y < BOARD_SIZE; y += 1) {
    for (let x = 0; x < BOARD_SIZE; x += 1) {
      if (board[y][x] !== 0) {
        for (let dy = -radius; dy <= radius; dy += 1) {
          for (let dx = -radius; dx <= radius; dx += 1) {
            const nx = x + dx;
            const ny = y + dy;
            if (isCellEmpty(board, nx, ny)) {
              targets.add(`${nx},${ny}`);
            }
          }
        }
      }
    }
  }
  return Array.from(targets).map((key) => {
    const [x, y] = key.split(",").map(Number);
    return { x, y };
  });
}
