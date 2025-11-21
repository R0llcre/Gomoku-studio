import fs from "fs";
import path from "path";
import Database from "better-sqlite3";
import { boardFromString, boardToString, countPieces } from "./gameLogic";
import { Cell, GameState, Move, Player } from "./types";

const defaultDir = path.join(process.cwd(), "data");
const customDbPath = process.env.GOMOKU_DB_PATH;
const dbPath = customDbPath
  ? path.resolve(customDbPath)
  : path.join(defaultDir, "gomoku.db");

const targetDir =
  customDbPath && customDbPath !== ":memory:"
    ? path.dirname(dbPath)
    : defaultDir;

if (targetDir && !fs.existsSync(targetDir)) {
  fs.mkdirSync(targetDir, { recursive: true });
}

const db = new Database(customDbPath ?? dbPath);
db.pragma("journal_mode = WAL");
db.pragma("foreign_keys = ON");

db.exec(`
  CREATE TABLE IF NOT EXISTS games (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    player_name TEXT,
    difficulty TEXT NOT NULL,
    status TEXT NOT NULL,
    winner TEXT,
    current_turn TEXT NOT NULL,
    board TEXT NOT NULL,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    ended_at TEXT
  );
  CREATE TABLE IF NOT EXISTS moves (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    game_id INTEGER NOT NULL,
    move_number INTEGER NOT NULL,
    player TEXT NOT NULL,
    x INTEGER NOT NULL,
    y INTEGER NOT NULL,
    created_at TEXT NOT NULL,
    FOREIGN KEY (game_id) REFERENCES games(id) ON DELETE CASCADE
  );
  CREATE INDEX IF NOT EXISTS idx_moves_game ON moves(game_id);
`);

interface GameRow {
  id: number;
  player_name?: string;
  difficulty: string;
  status: string;
  winner?: Player | null;
  current_turn: Player;
  board: string;
  created_at: string;
  updated_at: string;
  ended_at?: string | null;
}

const insertGame = db.prepare(
  `INSERT INTO games (player_name, difficulty, status, winner, current_turn, board, created_at, updated_at, ended_at)
   VALUES (@player_name, @difficulty, @status, @winner, @current_turn, @board, @created_at, @updated_at, @ended_at)`
);

const updateGame = db.prepare(
  `UPDATE games SET status=@status, winner=@winner, current_turn=@current_turn, board=@board, updated_at=@updated_at, ended_at=@ended_at WHERE id=@id`
);

const getGameStmt = db.prepare("SELECT * FROM games WHERE id = ?");
const listGamesStmt = db.prepare("SELECT * FROM games ORDER BY created_at DESC LIMIT ?");

const insertMoveStmt = db.prepare(
  `INSERT INTO moves (game_id, move_number, player, x, y, created_at)
   VALUES (@game_id, @move_number, @player, @x, @y, @created_at)`
);

const recentMovesStmt = db.prepare(
  `SELECT player, x, y, created_at as createdAt, move_number as moveNumber
   FROM moves WHERE game_id = ? ORDER BY move_number DESC LIMIT ?`
);

export function saveNewGame(params: {
  playerName?: string;
  difficulty: string;
  status: string;
  currentTurn: Player;
  board: Cell[][];
}): number {
  const now = new Date().toISOString();
  const boardString = boardToString(params.board);
  const result = insertGame.run({
    player_name: params.playerName,
    difficulty: params.difficulty,
    status: params.status,
    winner: null,
    current_turn: params.currentTurn,
    board: boardString,
    created_at: now,
    updated_at: now,
    ended_at: null,
  });
  return Number(result.lastInsertRowid);
}

export function updateGameState(params: {
  id: number;
  status: string;
  winner?: Player | null;
  currentTurn: Player;
  board: Cell[][];
  endedAt?: string | null;
}): void {
  updateGame.run({
    id: params.id,
    status: params.status,
    winner: params.winner ?? null,
    current_turn: params.currentTurn,
    board: boardToString(params.board),
    updated_at: new Date().toISOString(),
    ended_at: params.endedAt ?? null,
  });
}

export function fetchGame(id: number): GameState | null {
  const row = getGameStmt.get(id) as GameRow | undefined;
  if (!row) return null;
  const board = boardFromString(row.board);
  return {
    id: row.id,
    playerName: row.player_name || undefined,
    difficulty: row.difficulty as GameState["difficulty"],
    status: row.status as GameState["status"],
    winner: (row.winner as GameState["winner"]) ?? undefined,
    currentTurn: row.current_turn,
    board,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    endedAt: row.ended_at,
    lastMove: null,
    moveCount: countPieces(board),
  };
}

export function listGames(limit = 20): GameState[] {
  const rows = listGamesStmt.all(limit) as GameRow[];
  return rows.map((row) => {
    const board = boardFromString(row.board);
    return {
      id: row.id,
      playerName: row.player_name || undefined,
      difficulty: row.difficulty as GameState["difficulty"],
      status: row.status as GameState["status"],
      winner: (row.winner as GameState["winner"]) ?? undefined,
      currentTurn: row.current_turn,
      board,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
      endedAt: row.ended_at,
      lastMove: null,
      moveCount: countPieces(board),
    };
  });
}

export function recordMove(params: {
  gameId: number;
  moveNumber: number;
  player: Player;
  x: number;
  y: number;
}): void {
  insertMoveStmt.run({
    game_id: params.gameId,
    move_number: params.moveNumber,
    player: params.player,
    x: params.x,
    y: params.y,
    created_at: new Date().toISOString(),
  });
}

export function getRecentMoves(gameId: number, limit = 6): Move[] {
  const rows = recentMovesStmt.all(gameId, limit) as Move[];
  return rows.map((row) => ({ ...row, player: row.player as Player }));
}
