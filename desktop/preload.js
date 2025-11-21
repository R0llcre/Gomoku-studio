const { contextBridge } = require("electron");

const apiBase = process.env.GOMOKU_API_BASE || "http://localhost:4000/api";

contextBridge.exposeInMainWorld("__GOMOKU_API__", apiBase);
