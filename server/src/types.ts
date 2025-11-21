export type Player = "human" | "ai";

export type Difficulty = "easy" | "medium" | "hard" | "impossible";

export type Cell = 0 | 1 | 2; // 0 = empty, 1 = human, 2 = ai

export type GameStatus = "in-progress" | "human-won" | "ai-won" | "draw";

export interface Move {
  x: number;
  y: number;
  player: Player;
  createdAt?: string;
  moveNumber?: number;
}

export interface GameState {
  id: number;
  playerName?: string;
  difficulty: Difficulty;
  board: Cell[][];
  status: GameStatus;
  winner?: Player;
  currentTurn: Player;
  createdAt: string;
  updatedAt: string;
  endedAt?: string | null;
  lastMove?: Move | null;
  moveCount: number;
}

export const BOARD_SIZE = 15;
