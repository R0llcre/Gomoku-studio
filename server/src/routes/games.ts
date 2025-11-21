import { Router } from "express";
import {
  createGame,
  getGameById,
  getGameHistory,
  playerMove,
} from "../gameService";
import { Difficulty } from "../types";

const router = Router();
const difficulties: Difficulty[] = ["easy", "medium", "hard", "impossible"];

router.post("/games", (req, res) => {
  try {
    const { playerName, difficulty } = req.body as {
      playerName?: string;
      difficulty?: Difficulty;
    };
    if (!difficulty || !difficulties.includes(difficulty)) {
      return res.status(400).json({ error: "Invalid difficulty" });
    }
    const game = createGame(playerName, difficulty);
    return res.json({ game });
  } catch (error) {
    return res.status(500).json({ error: (error as Error).message });
  }
});

router.get("/games", (req, res) => {
  try {
    const limit = Number(req.query.limit) || 20;
    const games = getGameHistory(limit);
    return res.json({ games });
  } catch (error) {
    return res.status(500).json({ error: (error as Error).message });
  }
});

router.get("/games/:id", (req, res) => {
  try {
    const id = Number(req.params.id);
    if (Number.isNaN(id)) {
      return res.status(400).json({ error: "Invalid game id" });
    }
    const game = getGameById(id);
    return res.json({ game });
  } catch (error) {
    const message = (error as Error).message;
    if (message === "Game not found") {
      return res.status(404).json({ error: message });
    }
    return res.status(500).json({ error: message });
  }
});

router.post("/games/:id/move", (req, res) => {
  try {
    const id = Number(req.params.id);
    const { x, y } = req.body as { x?: number; y?: number };
    if (Number.isNaN(id)) {
      return res.status(400).json({ error: "Invalid game id" });
    }
    if (
      typeof x !== "number" ||
      typeof y !== "number" ||
      x < 0 ||
      y < 0 ||
      !Number.isInteger(x) ||
      !Number.isInteger(y)
    ) {
      return res.status(400).json({ error: "Invalid coordinates" });
    }
    const game = playerMove(id, x, y);
    return res.json({ game });
  } catch (error) {
    const message = (error as Error).message;
    const clientErrors = [
      "Game not found",
      "Game already finished",
      "Cell is already occupied",
      "Not your turn",
      "Move is outside the board",
    ];
    if (clientErrors.includes(message)) {
      return res.status(400).json({ error: message });
    }
    return res.status(500).json({ error: message });
  }
});

export default router;
