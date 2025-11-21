import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import App from "./App";

vi.mock("./api", () => {
  const makeBoard = () =>
    Array.from({ length: 15 }, () => Array.from({ length: 15 }, () => 0));
  const startGame = vi.fn().mockResolvedValue({
    id: 1,
    playerName: "Tester",
    difficulty: "easy",
    board: makeBoard(),
    status: "in-progress",
    winner: undefined,
    currentTurn: "human",
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    endedAt: null,
    lastMove: null,
    moveCount: 0,
    recentMoves: [],
  });

  return {
    fetchGameById: vi.fn(),
    fetchHistory: vi.fn().mockResolvedValue([]),
    makeMove: vi.fn(),
    startGame,
  };
});

describe("App UI", () => {
  it("renders hero and call to action", async () => {
    render(<App />);
    expect(
      screen.getByText(/挑战 15x15 五子棋 AI/i)
    ).toBeInTheDocument();
    expect(screen.getByText("开局")).toBeInTheDocument();
    await waitFor(() => {
      expect(screen.getByText("对局历史")).toBeInTheDocument();
    });
  });

  it("starts a new game with mocked API", async () => {
    render(<App />);
    await userEvent.click(screen.getByText("开局"));
    await waitFor(() => {
      expect(screen.getByText("落子数")).toBeInTheDocument();
    });
  });
});
