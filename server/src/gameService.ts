import { chooseAIMove } from "./ai";
import {
  applyMove,
  createEmptyBoard,
  hasFiveInRow,
  isCellEmpty,
  isDraw,
  isInsideBoard,
} from "./gameLogic";
import {
  fetchGame,
  getRecentMoves,
  listGames,
  recordMove,
  saveNewGame,
  updateGameState,
} from "./store";
import { Difficulty, GameState, Move } from "./types";

export interface GameView extends GameState {
  recentMoves: Move[];
}

function withRecentMoves(game: GameState): GameView {
  const moves = getRecentMoves(game.id, 12);
  return { ...game, recentMoves: moves.slice().reverse() };
}

export function createGame(
  playerName: string | undefined,
  difficulty: Difficulty
): GameView {
  const board = createEmptyBoard();
  const id = saveNewGame({
    playerName,
    difficulty,
    status: "in-progress",
    currentTurn: "human",
    board,
  });
  const created = fetchGame(id);
  if (!created) {
    throw new Error("Failed to create game");
  }
  return withRecentMoves(created);
}

export function getGameById(id: number): GameView {
  const game = fetchGame(id);
  if (!game) {
    throw new Error("Game not found");
  }
  return withRecentMoves(game);
}

export function getGameHistory(limit = 20): GameView[] {
  return listGames(limit).map(withRecentMoves);
}

export function playerMove(
  id: number,
  x: number,
  y: number
): GameView {
  const game = fetchGame(id);
  if (!game) {
    throw new Error("Game not found");
  }
  if (game.status !== "in-progress") {
    throw new Error("Game already finished");
  }
  if (game.currentTurn !== "human") {
    throw new Error("Not your turn");
  }
  if (!isInsideBoard(x, y)) {
    throw new Error("Move is outside the board");
  }
  if (!isCellEmpty(game.board, x, y)) {
    throw new Error("Cell is already occupied");
  }

  const humanMoveNumber = game.moveCount + 1;
  const boardAfterHuman = applyMove(game.board, x, y, "human");
  recordMove({ gameId: id, moveNumber: humanMoveNumber, player: "human", x, y });

  if (hasFiveInRow(boardAfterHuman, x, y, "human")) {
    const winnerState: GameState = {
      ...game,
      board: boardAfterHuman,
      status: "human-won",
      winner: "human",
      currentTurn: "human",
      endedAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      moveCount: humanMoveNumber,
      lastMove: { x, y, player: "human" },
    };
    updateGameState({
      id,
      status: "human-won",
      winner: "human",
      currentTurn: "human",
      board: boardAfterHuman,
      endedAt: winnerState.endedAt,
    });
    return withRecentMoves(winnerState);
  }

  if (isDraw(boardAfterHuman)) {
    const drawState: GameState = {
      ...game,
      board: boardAfterHuman,
      status: "draw",
      winner: undefined,
      currentTurn: "human",
      endedAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      moveCount: humanMoveNumber,
      lastMove: { x, y, player: "human" },
    };
    updateGameState({
      id,
      status: "draw",
      winner: null,
      currentTurn: "human",
      board: boardAfterHuman,
      endedAt: drawState.endedAt,
    });
    return withRecentMoves(drawState);
  }

  const aiMove = chooseAIMove(boardAfterHuman, game.difficulty);
  const aiMoveNumber = humanMoveNumber + 1;
  const boardAfterAI = applyMove(boardAfterHuman, aiMove.x, aiMove.y, "ai");
  recordMove({
    gameId: id,
    moveNumber: aiMoveNumber,
    player: "ai",
    x: aiMove.x,
    y: aiMove.y,
  });

  let status: GameState["status"] = "in-progress";
  let winner: GameState["winner"] | null = null;
  let endedAt: string | null = null;
  if (hasFiveInRow(boardAfterAI, aiMove.x, aiMove.y, "ai")) {
    status = "ai-won";
    winner = "ai";
    endedAt = new Date().toISOString();
  } else if (isDraw(boardAfterAI)) {
    status = "draw";
    endedAt = new Date().toISOString();
  }

  const nextTurn: GameState["currentTurn"] =
    status === "in-progress" ? "human" : winner ?? "human";

  updateGameState({
    id,
    status,
    winner,
    currentTurn: nextTurn,
    board: boardAfterAI,
    endedAt,
  });

  const nextState: GameState = {
    ...game,
    board: boardAfterAI,
    status,
    winner: winner ?? undefined,
    currentTurn: nextTurn,
    endedAt: endedAt ?? undefined,
    updatedAt: new Date().toISOString(),
    moveCount: aiMoveNumber,
    lastMove: { ...aiMove, player: "ai" },
  };
  return withRecentMoves(nextState);
}
