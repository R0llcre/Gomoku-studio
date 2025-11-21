import cors from "cors";
import express from "express";
import gamesRouter from "./routes/games";

export function createApp() {
  const app = express();
  app.use(cors());
  app.use(express.json());

  app.get("/health", (_req, res) => {
    res.json({ status: "ok" });
  });

  app.use("/api", gamesRouter);
  return app;
}

export const app = createApp();
