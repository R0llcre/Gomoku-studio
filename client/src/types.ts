export type Player = "human" | "ai";

export type Difficulty = "easy" | "medium" | "hard" | "impossible";

export type GameStatus = "in-progress" | "human-won" | "ai-won" | "draw";

export interface Move {
  x: number;
  y: number;
  player: Player;
  createdAt?: string;
  moveNumber?: number;
}

export interface GameView {
  id: number;
  playerName?: string;
  difficulty: Difficulty;
  board: number[][];
  status: GameStatus;
  winner?: Player;
  currentTurn: Player;
  createdAt: string;
  updatedAt: string;
  endedAt?: string | null;
  lastMove?: Move | null;
  moveCount: number;
  recentMoves: Move[];
}
