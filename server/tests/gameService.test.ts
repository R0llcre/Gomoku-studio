import fs from "fs";
import path from "path";
import request from "supertest";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

const TEST_DB = path.join(process.cwd(), "data", "gomoku-test.db");
let app: import("express").Express;

beforeAll(async () => {
  process.env.GOMOKU_DB_PATH = TEST_DB;
  const mod = await import("../src/app");
  app = mod.createApp();
});

afterAll(() => {
  if (fs.existsSync(TEST_DB)) {
    fs.rmSync(TEST_DB);
  }
});

describe("Gomoku API", () => {
  it("creates a new game", async () => {
    const res = await request(app)
      .post("/api/games")
      .send({ playerName: "Tester", difficulty: "easy" })
      .expect(200);

    expect(res.body.game).toBeDefined();
    expect(res.body.game.board).toHaveLength(15);
    expect(res.body.game.status).toBe("in-progress");
    expect(res.body.game.moveCount).toBe(0);
  });

  it("accepts a move and responds with AI reply", async () => {
    const { body } = await request(app)
      .post("/api/games")
      .send({ playerName: "Tester", difficulty: "easy" })
      .expect(200);

    const gameId = body.game.id;
    const moveRes = await request(app)
      .post(`/api/games/${gameId}/move`)
      .send({ x: 7, y: 7 })
      .expect(200);

    const updated = moveRes.body.game;
    expect(updated.moveCount).toBeGreaterThanOrEqual(1);
    expect(updated.board[7][7]).toBe(1);
  });

  it("rejects invalid moves", async () => {
    const { body } = await request(app)
      .post("/api/games")
      .send({ playerName: "Tester", difficulty: "easy" })
      .expect(200);
    const gameId = body.game.id;

    await request(app)
      .post(`/api/games/${gameId}/move`)
      .send({ x: 1, y: 1 })
      .expect(200);
    const res = await request(app)
      .post(`/api/games/${gameId}/move`)
      .send({ x: 1, y: 1 })
      .expect(400);

    expect(res.body.error).toMatch(/occupied/i);
  });
});
