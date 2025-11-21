import {
  applyMove,
  getEmptyCells,
  getNeighboringEmptyCells,
  hasFiveInRow,
  isCellEmpty,
  isInsideBoard,
  playerToCell,
} from "./gameLogic";
import { BOARD_SIZE, Cell, Difficulty } from "./types";

const INF = 1_000_000_000_000;
const WIN_SCORE = 1_000_000_000;
const IMPOSSIBLE_TIME_MS = 1800;
const IMPOSSIBLE_MAX_DEPTH = 5;

const PATTERN_SCORES = {
  five: 100_000_000,
  openFour: 3_000_000,
  blockedFour: 600_000,
  openThree: 50_000,
  blockedThree: 7_500,
  openTwo: 1_200,
  blockedTwo: 200,
};

const directions: Array<[number, number]> = [
  [1, 0],
  [0, 1],
  [1, 1],
  [1, -1],
];

function scorePattern(length: number, openEnds: number): number {
  if (length >= 5) return 1_000_000;
  if (length === 4 && openEnds === 2) return 80_000;
  if (length === 4 && openEnds === 1) return 18_000;
  if (length === 3 && openEnds === 2) return 6_000;
  if (length === 3 && openEnds === 1) return 1_500;
  if (length === 2 && openEnds === 2) return 450;
  if (length === 2 && openEnds === 1) return 120;
  if (length === 1 && openEnds === 2) return 45;
  return length * 4 + openEnds * 2;
}

function evaluateCellForPlayer(
  board: Cell[][],
  x: number,
  y: number,
  playerValue: Cell
): number {
  let score = 0;
  directions.forEach(([dx, dy]) => {
    let countForward = 0;
    let cx = x + dx;
    let cy = y + dy;
    while (isInsideBoard(cx, cy) && board[cy][cx] === playerValue) {
      countForward += 1;
      cx += dx;
      cy += dy;
    }
    const openForward = isInsideBoard(cx, cy) && board[cy][cx] === 0;

    let countBackward = 0;
    cx = x - dx;
    cy = y - dy;
    while (isInsideBoard(cx, cy) && board[cy][cx] === playerValue) {
      countBackward += 1;
      cx -= dx;
      cy -= dy;
    }
    const openBackward = isInsideBoard(cx, cy) && board[cy][cx] === 0;

    const length = 1 + countForward + countBackward;
    const openEnds = (openForward ? 1 : 0) + (openBackward ? 1 : 0);
    score += scorePattern(length, openEnds);
  });

  const center = (BOARD_SIZE - 1) / 2;
  const centerDistance = Math.abs(x - center) + Math.abs(y - center);
  score += Math.max(0, 20 - centerDistance);
  return score;
}

function combinedHeuristic(board: Cell[][], x: number, y: number): number {
  const aiValue = playerToCell.ai;
  const humanValue = playerToCell.human;
  const attack = evaluateCellForPlayer(board, x, y, aiValue);
  const defend = evaluateCellForPlayer(board, x, y, humanValue);
  return attack * 1.1 + defend;
}

function distanceToCenter(x: number, y: number): number {
  const center = (BOARD_SIZE - 1) / 2;
  return Math.abs(x - center) + Math.abs(y - center);
}

function candidateMoves(board: Cell[][]): Array<{ x: number; y: number }> {
  const neighbors = getNeighboringEmptyCells(board, 2);
  if (neighbors.length > 0) {
    return neighbors.sort(
      (a, b) => distanceToCenter(a.x, a.y) - distanceToCenter(b.x, b.y)
    );
  }
  const empties = getEmptyCells(board);
  if (empties.length === 0) return [];

  const center = (BOARD_SIZE - 1) / 2;
  const centerCell = empties.find((c) => c.x === center && c.y === center);
  if (centerCell) return [centerCell];
  return [empties[Math.floor(Math.random() * empties.length)]];
}

function bestHeuristicMove(board: Cell[][]): { x: number; y: number } {
  const candidates = candidateMoves(board);
  let best = candidates[0];
  let bestScore = -Infinity;
  candidates.forEach((move) => {
    const score = combinedHeuristic(board, move.x, move.y);
    if (score > bestScore) {
      best = move;
      bestScore = score;
    }
  });
  return best;
}

function pickEasyMove(board: Cell[][]): { x: number; y: number } {
  const candidates = candidateMoves(board);

  for (const move of candidates) {
    if (hasFiveInRow(applyMove(board, move.x, move.y, "ai"), move.x, move.y, "ai")) {
      return move;
    }
  }
  for (const move of candidates) {
    if (hasFiveInRow(applyMove(board, move.x, move.y, "human"), move.x, move.y, "human")) {
      return move;
    }
  }

  const scored = candidates
    .map((m) => ({ m, score: combinedHeuristic(board, m.x, m.y) }))
    .sort((a, b) => b.score - a.score);
  const top = scored.slice(0, Math.min(6, scored.length));
  return top[Math.floor(Math.random() * top.length)].m;
}

function pickMediumMove(board: Cell[][]): { x: number; y: number } {
  const candidates = candidateMoves(board).slice(0, 18);

  for (const move of candidates) {
    if (hasFiveInRow(applyMove(board, move.x, move.y, "ai"), move.x, move.y, "ai")) {
      return move;
    }
  }
  for (const move of candidates) {
    if (hasFiveInRow(applyMove(board, move.x, move.y, "human"), move.x, move.y, "human")) {
      return move;
    }
  }

  let best = candidates[0];
  let bestScore = -Infinity;
  candidates.forEach((move) => {
    const defend = evaluateCellForPlayer(board, move.x, move.y, playerToCell.human);
    const attack = evaluateCellForPlayer(board, move.x, move.y, playerToCell.ai);
    const score = attack * 1.05 + defend * 0.85;
    if (score > bestScore) {
      best = move;
      bestScore = score;
    }
  });
  return best;
}

function bestResponseScore(board: Cell[][], playerValue: Cell): number {
  const candidates = candidateMoves(board).slice(0, 12);
  let best = -Infinity;
  candidates.forEach(({ x, y }) => {
    const score = evaluateCellForPlayer(board, x, y, playerValue);
    best = Math.max(best, score);
  });
  return best;
}

function pickHardMove(board: Cell[][]): { x: number; y: number } {
  const candidates = candidateMoves(board).slice(0, 25);
  let bestMove = candidates[0];
  let bestScore = -Infinity;

  for (const move of candidates) {
    if (hasFiveInRow(applyMove(board, move.x, move.y, "ai"), move.x, move.y, "ai")) {
      return move;
    }
  }

  for (const move of candidates) {
    if (
      hasFiveInRow(
        applyMove(board, move.x, move.y, "human"),
        move.x,
        move.y,
        "human"
      )
    ) {
      return move;
    }
  }

  for (const move of candidates) {
    const afterAIMove = applyMove(board, move.x, move.y, "ai");
    const humanThreat = bestResponseScore(afterAIMove, playerToCell.human);
    const base = combinedHeuristic(board, move.x, move.y);
    const margin = base - humanThreat * 0.65;
    if (margin > bestScore) {
      bestScore = margin;
      bestMove = move;
    }
  }
  return bestMove;
}

function evaluatePosition(board: Cell[][]): number {
  type PatternCounter = {
    five: number;
    openFour: number;
    blockedFour: number;
    openThree: number;
    blockedThree: number;
    openTwo: number;
    blockedTwo: number;
  };

  const emptyCounter = (): PatternCounter => ({
    five: 0,
    openFour: 0,
    blockedFour: 0,
    openThree: 0,
    blockedThree: 0,
    openTwo: 0,
    blockedTwo: 0,
  });

  const addCounter = (a: PatternCounter, b: PatternCounter) => {
    a.five += b.five;
    a.openFour += b.openFour;
    a.blockedFour += b.blockedFour;
    a.openThree += b.openThree;
    a.blockedThree += b.blockedThree;
    a.openTwo += b.openTwo;
    a.blockedTwo += b.blockedTwo;
  };

  const classifySegment = (
    count: number,
    openLeft: boolean,
    openRight: boolean,
    counter: PatternCounter
  ) => {
    if (count >= 5) {
      counter.five += 1;
      return;
    }
    if (count === 4) {
      if (openLeft && openRight) counter.openFour += 1;
      else if (openLeft || openRight) counter.blockedFour += 1;
      return;
    }
    if (count === 3) {
      if (openLeft && openRight) counter.openThree += 1;
      else if (openLeft || openRight) counter.blockedThree += 1;
      return;
    }
    if (count === 2) {
      if (openLeft && openRight) counter.openTwo += 1;
      else if (openLeft || openRight) counter.blockedTwo += 1;
    }
  };

  const detectJumpPatterns = (line: number[], value: Cell, counter: PatternCounter) => {
    for (let i = 0; i + 4 < line.length; i += 1) {
      const window = line.slice(i, i + 5);
      const stones = window.filter((c) => c === value).length;
      const empties = window.filter((c) => c === 0).length;
      if (stones === 4 && empties === 1) {
        counter.blockedFour += 1;
      } else if (stones === 3 && empties === 2 && window[0] === 0 && window[4] === 0) {
        // only count as open three if both ends are empty
        counter.openThree += 1;
      }
    }
  };

  const scanLine = (line: number[], value: Cell): PatternCounter => {
    const counter = emptyCounter();
    let i = 0;
    while (i < line.length) {
      if (line[i] !== value) {
        i += 1;
        continue;
      }
      let j = i;
      while (j < line.length && line[j] === value) {
        j += 1;
      }
      const count = j - i;
      const openLeft = i - 1 >= 0 && line[i - 1] === 0;
      const openRight = j < line.length && line[j] === 0;
      classifySegment(count, openLeft, openRight, counter);
      i = j;
    }
    detectJumpPatterns(line, value, counter);
    return counter;
  };

  const evaluatePlayer = (value: Cell): PatternCounter => {
    const counter = emptyCounter();

    // horizontal
    for (let y = 0; y < BOARD_SIZE; y += 1) {
      addCounter(counter, scanLine(board[y], value));
    }
    // vertical
    for (let x = 0; x < BOARD_SIZE; x += 1) {
      const line = [];
      for (let y = 0; y < BOARD_SIZE; y += 1) line.push(board[y][x]);
      addCounter(counter, scanLine(line, value));
    }
    // diag down-right
    for (let k = -(BOARD_SIZE - 1); k <= BOARD_SIZE - 1; k += 1) {
      const line = [];
      for (let x = 0; x < BOARD_SIZE; x += 1) {
        const y = x - k;
        if (y >= 0 && y < BOARD_SIZE) line.push(board[y][x]);
      }
      if (line.length >= 5) addCounter(counter, scanLine(line, value));
    }
    // diag up-right
    for (let k = 0; k <= (BOARD_SIZE - 1) * 2; k += 1) {
      const line = [];
      for (let x = 0; x < BOARD_SIZE; x += 1) {
        const y = k - x;
        if (y >= 0 && y < BOARD_SIZE) line.push(board[y][x]);
      }
      if (line.length >= 5) addCounter(counter, scanLine(line, value));
    }
    return counter;
  };

  const scorePatterns = (c: PatternCounter): number =>
    c.five * PATTERN_SCORES.five +
    c.openFour * PATTERN_SCORES.openFour +
    c.blockedFour * PATTERN_SCORES.blockedFour +
    c.openThree * PATTERN_SCORES.openThree +
    c.blockedThree * PATTERN_SCORES.blockedThree +
    c.openTwo * PATTERN_SCORES.openTwo +
    c.blockedTwo * PATTERN_SCORES.blockedTwo;

  const aiPatterns = evaluatePlayer(playerToCell.ai);
  const humanPatterns = evaluatePlayer(playerToCell.human);

  const aiScore = scorePatterns(aiPatterns);
  const humanScore = scorePatterns(humanPatterns);

  const mobility = candidateMoves(board).length * 25;

  return aiScore - humanScore * 1.08 + mobility;
}

type KillerTable = Array<Array<{ x: number; y: number } | undefined>>;

interface SearchContext {
  start: number;
  timeLimit: number;
  killer: KillerTable;
  history: Map<string, number>;
  nodes: number;
  timeout: boolean;
}

interface SearchResult {
  score: number;
  move?: { x: number; y: number };
  timeout?: boolean;
}

function moveKey(move: { x: number; y: number }): string {
  return `${move.x},${move.y}`;
}

function orderedCandidates(
  board: Cell[][],
  limit: number,
  currentPlayer: "ai" | "human",
  ctx: SearchContext,
  ply: number
): Array<{ x: number; y: number }> {
  const candidates = candidateMoves(board);
  const killerAtPly = ctx.killer[ply] ?? [];
  return candidates
    .map((m) => {
      const base = combinedHeuristic(board, m.x, m.y);
      const historyScore = ctx.history.get(moveKey(m)) ?? 0;
      const isKiller = killerAtPly.some((k) => k && k.x === m.x && k.y === m.y);
      const bonus =
        (currentPlayer === "ai" ? base : base * 0.9) +
        historyScore * 0.5 +
        (isKiller ? 2_000 : 0);
      return { m, score: bonus };
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map(({ m }) => m);
}

function alphaBeta(
  board: Cell[][],
  depth: number,
  alpha: number,
  beta: number,
  maximizing: boolean,
  ctx: SearchContext,
  ply: number,
  lastMove?: { x: number; y: number; player: "ai" | "human" }
): SearchResult {
  ctx.nodes += 1;
  if (Date.now() - ctx.start > ctx.timeLimit) {
    ctx.timeout = true;
    return { score: evaluatePosition(board), timeout: true };
  }

  if (lastMove) {
    const { x, y, player } = lastMove;
    if (hasFiveInRow(board, x, y, player)) {
      const signed = player === "ai" ? WIN_SCORE - ply : -WIN_SCORE + ply;
      return { score: signed };
    }
  }

  if (depth === 0 || getEmptyCells(board).length === 0) {
    return { score: evaluatePosition(board) };
  }

  const currentPlayer: "ai" | "human" = maximizing ? "ai" : "human";
  const candidates = orderedCandidates(
    board,
    maximizing ? 22 : 16,
    currentPlayer,
    ctx,
    ply
  );
  if (candidates.length === 0) {
    return { score: evaluatePosition(board) };
  }

  let bestMove: { x: number; y: number } | undefined;
  let bestScore = maximizing ? -INF : INF;
  const killersAtPly = ctx.killer[ply] ?? [];

  for (const move of candidates) {
    const nextBoard = applyMove(board, move.x, move.y, currentPlayer);
    const immediateWin = hasFiveInRow(nextBoard, move.x, move.y, currentPlayer);
    let result: SearchResult;
    if (immediateWin) {
      const score = maximizing ? WIN_SCORE - ply : -WIN_SCORE + ply;
      result = { score };
    } else {
      result = alphaBeta(
        nextBoard,
        depth - 1,
        alpha,
        beta,
        !maximizing,
        ctx,
        ply + 1,
        { x: move.x, y: move.y, player: currentPlayer }
      );
    }

    if (ctx.timeout) {
      return { score: evaluatePosition(board), timeout: true };
    }

    if (maximizing) {
      if (result.score > bestScore) {
        bestScore = result.score;
        bestMove = move;
      }
      if (bestScore > alpha) {
        alpha = bestScore;
      }
      if (alpha >= beta) {
        ctx.history.set(moveKey(move), (ctx.history.get(moveKey(move)) ?? 0) + depth * 10);
        if (!killersAtPly.some((k) => k && k.x === move.x && k.y === move.y)) {
          ctx.killer[ply] = [move, killersAtPly[0]];
        }
        break;
      }
    } else {
      if (result.score < bestScore) {
        bestScore = result.score;
        bestMove = move;
      }
      if (bestScore < beta) {
        beta = bestScore;
      }
      if (alpha >= beta) {
        ctx.history.set(moveKey(move), (ctx.history.get(moveKey(move)) ?? 0) + depth * 6);
        if (!killersAtPly.some((k) => k && k.x === move.x && k.y === move.y)) {
          ctx.killer[ply] = [move, killersAtPly[0]];
        }
        break;
      }
    }
  }

  return { score: bestScore, move: bestMove };
}

function searchImpossibleMove(board: Cell[][]): { x: number; y: number } {
  const ctx: SearchContext = {
    start: Date.now(),
    timeLimit: IMPOSSIBLE_TIME_MS,
    killer: [],
    history: new Map(),
    nodes: 0,
    timeout: false,
  };

  let best: { move?: { x: number; y: number }; score: number } = {
    move: undefined,
    score: -INF,
  };

  for (let depth = 1; depth <= IMPOSSIBLE_MAX_DEPTH; depth += 1) {
    const result = alphaBeta(
      board,
      depth,
      -INF,
      INF,
      true,
      ctx,
      0,
      undefined
    );
    if (ctx.timeout) {
      break;
    }
    if (result.move && result.score > best.score) {
      best = { move: result.move, score: result.score };
    }
  }

  if (best.move) {
    return best.move;
  }

  return pickHardMove(board);
}

export function chooseAIMove(
  board: Cell[][],
  difficulty: Difficulty
): { x: number; y: number } {
  const available = getEmptyCells(board);
  if (available.length === 0) {
    throw new Error("Board is full");
  }

  if (difficulty === "easy") {
    return pickEasyMove(board);
  }
  if (difficulty === "medium") {
    return pickMediumMove(board);
  }
  if (difficulty === "impossible") {
    return searchImpossibleMove(board);
  }
  return pickHardMove(board);
}
