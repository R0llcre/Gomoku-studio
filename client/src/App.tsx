import { useEffect, useMemo, useState } from "react";
import "./App.css";
import Board from "./components/Board";
import {
  fetchGameById,
  fetchHistory,
  makeMove,
  startGame,
} from "./api";
import type { Difficulty, GameStatus, GameView } from "./types";

const statusCopy: Record<GameStatus, string> = {
  "in-progress": "对局进行中",
  "human-won": "你获胜了",
  "ai-won": "AI 获胜",
  draw: "平局",
};

const difficultyCopy: Record<Difficulty, string> = {
  easy: "入门",
  medium: "均衡",
  hard: "挑战",
  impossible: "不败",
};

function prettyTime(iso?: string | null): string {
  if (!iso) return "-";
  const date = new Date(iso);
  return `${date.toLocaleDateString()} ${date.toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
  })}`;
}

export default function App() {
  const [playerName, setPlayerName] = useState("Player");
  const [difficulty, setDifficulty] = useState<Difficulty>("medium");
  const [game, setGame] = useState<GameView | null>(null);
  const [history, setHistory] = useState<GameView[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string>("等待开局");

  useEffect(() => {
    loadHistory();
  }, []);

  const stats = useMemo(() => {
    const total = history.length;
    const humanWins = history.filter((h) => h.status === "human-won").length;
    const aiWins = history.filter((h) => h.status === "ai-won").length;
    const draws = history.filter((h) => h.status === "draw").length;
    return { total, humanWins, aiWins, draws };
  }, [history]);

  const lastMove = game?.recentMoves?.[game.recentMoves.length - 1];

  async function loadHistory() {
    try {
      const games = await fetchHistory(12);
      setHistory(games);
    } catch (err) {
      setError((err as Error).message);
    }
  }

  async function handleStart() {
    setBusy(true);
    setError(null);
    try {
      const next = await startGame(playerName.trim() || "Player", difficulty);
      setGame(next);
      setInfo("新对局已创建，轮到你先手");
      await loadHistory();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function handleCellClick(x: number, y: number) {
    if (!game || game.status !== "in-progress" || busy) return;
    setBusy(true);
    setError(null);
    try {
      const updated = await makeMove(game.id, x, y);
      setGame(updated);
      setInfo(statusCopy[updated.status]);
      await loadHistory();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function handleResume(id: number) {
    setBusy(true);
    setError(null);
    try {
      const existing = await fetchGameById(id);
      setGame(existing);
      setInfo(statusCopy[existing.status]);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  const statusBadgeClass =
    game?.status === "human-won"
      ? "badge success"
      : game?.status === "ai-won"
        ? "badge danger"
        : game?.status === "draw"
          ? "badge neutral"
          : "badge wait";

  return (
    <div className="app-shell">
      <header className="hero">
        <div>
          <div className="brand-banner">
            <div className="brand-mark">GS</div>
            <div>
              <p className="brand-name">Gomoku Studio</p>
              <p className="brand-sub">AI 五子棋训练室</p>
            </div>
          </div>
          <p className="eyebrow">Gomoku Studio · AI 对手</p>
          <h1>立即开局，挑战 15x15 五子棋 AI</h1>
          <p className="lede">
            选择难度、落子对战、记录每一局的胜负走势。我们为你准备了
            三档智能对手与实时对局记录。
          </p>
          <div className="hero-pills">
            <span className="pill">对战 AI</span>
            <span className="pill">实时评估</span>
            <span className="pill">历史留存</span>
            <span className="pill strong">不败模式</span>
          </div>
        </div>
        <div className="hero-metrics">
          <div>
            <p>累计对局</p>
            <strong>{stats.total}</strong>
          </div>
          <div>
            <p>玩家胜率</p>
            <strong>
              {stats.total
                ? Math.round((stats.humanWins / stats.total) * 100)
                : 0}
              %
            </strong>
          </div>
          <div>
            <p>AI 胜场</p>
            <strong>{stats.aiWins}</strong>
          </div>
        </div>
      </header>

      <main className="layout">
        <section className="board-card">
          <div className="board-header">
            <div>
              <p className="label">当前对局</p>
              <h2>{game ? `#${game.id}` : "尚未开局"}</h2>
              <p className="muted">
                {game
                  ? `${difficultyCopy[game.difficulty]}模式 · ${statusCopy[game.status]}`
                  : "选择难度并点击开局开始博弈"}
              </p>
            </div>
            {game && <span className={statusBadgeClass}>{statusCopy[game.status]}</span>}
          </div>

          <div className="board-area">
            {game ? (
              <>
                <Board
                  board={game.board}
                  lastMove={lastMove}
                  onCellClick={handleCellClick}
                  disabled={busy || game.status !== "in-progress"}
                />
                <div className="status-panel">
                  <div className="status-row">
                    <span>轮到</span>
                    <strong>
                      {game.currentTurn === "human" ? "你" : "AI"}
                    </strong>
                  </div>
                  <div className="status-row">
                    <span>落子数</span>
                    <strong>{game.moveCount}</strong>
                  </div>
                  <div className="status-row">
                    <span>最后落子</span>
                    <strong>
                      {lastMove
                        ? `${lastMove.player === "human" ? "你" : "AI"} · (${lastMove.x + 1}, ${lastMove.y + 1})`
                        : "尚无落子"}
                    </strong>
                  </div>
                  <p className="info-text">{info}</p>
                  {error && <p className="error-text">{error}</p>}
                </div>
              </>
            ) : (
              <div className="empty-state">
                <p className="eyebrow">准备对战</p>
                <h3>开启一局全新的五子棋</h3>
                <p>选择难度后点击“开局”，你将先手落子，AI 会即时回应。</p>
              </div>
            )}
          </div>
        </section>

        <aside className="side-panel">
          <div className="card">
            <div className="card-header">
              <h3>开局 / 配置</h3>
              <span className="badge ghost">实时保存</span>
            </div>
            <label className="field">
              <span>玩家昵称</span>
              <input
                value={playerName}
                onChange={(e) => setPlayerName(e.target.value)}
                placeholder="留空则使用 Player"
              />
            </label>
            <label className="field">
              <span>选择难度</span>
              <div className="difficulty-group">
                {(["easy", "medium", "hard", "impossible"] as Difficulty[]).map((level) => (
                  <button
                    key={level}
                    type="button"
                    className={`chip ${difficulty === level ? "active" : ""}`}
                    onClick={() => setDifficulty(level)}
                  >
                    {difficultyCopy[level]}
                  </button>
                ))}
              </div>
            </label>
            <button
              className="primary"
              type="button"
              onClick={handleStart}
              disabled={busy}
            >
              {busy ? "处理中..." : "开局"}
            </button>
          </div>

          <div className="card">
            <div className="card-header">
              <h3>对局历史</h3>
              <button className="link" type="button" onClick={loadHistory}>
                刷新
              </button>
            </div>
            <ul className="history-list">
              {history.map((item) => (
                <li key={item.id} className="history-item">
                  <div>
                    <p className="history-title">
                      #{item.id} · {difficultyCopy[item.difficulty]}
                    </p>
                    <p className="muted small">
                      {prettyTime(item.createdAt)} · {statusCopy[item.status]}
                    </p>
                  </div>
                  <div className="history-actions">
                    <span
                      className={`badge tiny ${
                        item.status === "human-won"
                          ? "success"
                          : item.status === "ai-won"
                            ? "danger"
                            : item.status === "draw"
                              ? "neutral"
                              : "wait"
                      }`}
                    >
                      {item.status === "in-progress" ? "进行中" : "已结束"}
                    </span>
                    <button
                      type="button"
                      className="ghost-button"
                      onClick={() => handleResume(item.id)}
                      disabled={busy}
                    >
                      查看
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          </div>

          <div className="card stats">
            <h3>战绩概览</h3>
            <div className="stat-grid">
              <div>
                <p className="muted small">玩家胜</p>
                <strong>{stats.humanWins}</strong>
              </div>
              <div>
                <p className="muted small">AI 胜</p>
                <strong>{stats.aiWins}</strong>
              </div>
              <div>
                <p className="muted small">平局</p>
                <strong>{stats.draws}</strong>
              </div>
            </div>
          </div>
        </aside>
      </main>
    </div>
  );
}
