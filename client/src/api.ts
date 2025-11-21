import type { Difficulty, GameView } from "./types";

declare global {
  interface Window {
    __GOMOKU_API__?: string;
  }
}

const runtimeApi =
  typeof window !== "undefined" ? window.__GOMOKU_API__ : undefined;
const API_BASE =
  runtimeApi ?? import.meta.env.VITE_API_URL ?? "http://localhost:4000/api";

async function parseResponse<T>(response: Response): Promise<T> {
  const payload = await response.json();
  if (!response.ok) {
    const message = (payload && (payload.error || payload.message)) ?? "Request failed";
    throw new Error(message);
  }
  return payload as T;
}

export async function startGame(
  playerName: string,
  difficulty: Difficulty
): Promise<GameView> {
  const response = await fetch(`${API_BASE}/games`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ playerName, difficulty }),
  });
  const data = await parseResponse<{ game: GameView }>(response);
  return data.game;
}

export async function makeMove(
  gameId: number,
  x: number,
  y: number
): Promise<GameView> {
  const response = await fetch(`${API_BASE}/games/${gameId}/move`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ x, y }),
  });
  const data = await parseResponse<{ game: GameView }>(response);
  return data.game;
}

export async function fetchHistory(limit = 12): Promise<GameView[]> {
  const response = await fetch(`${API_BASE}/games?limit=${limit}`);
  const data = await parseResponse<{ games: GameView[] }>(response);
  return data.games;
}

export async function fetchGameById(id: number): Promise<GameView> {
  const response = await fetch(`${API_BASE}/games/${id}`);
  const data = await parseResponse<{ game: GameView }>(response);
  return data.game;
}
