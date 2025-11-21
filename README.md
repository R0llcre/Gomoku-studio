# Gomoku Studio · AI 五子棋训练室

一款 15x15 五子棋训练应用：四档 AI 难度（含“不败”模式）、本地自带战绩记录、跨平台 Electron 桌面端，一键开局随时复盘。

## 亮点
- 四档 AI（入门/均衡/挑战/不败），一键开局，落子即时回应。
- 对局面板高亮最后一步，实时显示当前回合、落子数、胜负状态。
- 本地 SQLite 存档，自动记录对局历史并可点击续盘/查看。
- 桌面端打包（Electron + electron-builder），离线也能玩；同时提供 Web 预览。
- 全链路 TypeScript，内置 Vitest 测试，易于二次开发。

## 快速开始
安装依赖（根目录 + server + client）：
```bash
npm install
npm --prefix server install
npm --prefix client install
```

本地开发（前后端分开）：
```bash
npm run dev:server   # 4000 端口，提供 /api
npm run dev:client   # 5173 端口，VITE_API_URL 默认指向本地 4000
```

Electron 调试（自动拉起 server+client+桌面）：
```bash
npm run desktop:dev
```

打包桌面应用（输出在 `release/`）：
```bash
npm run desktop:build
```

测试：
```bash
npm test   # 依次跑 server 与 client 的 Vitest 套件
```

## API 速览
- `POST /api/games` `{ playerName: string, difficulty: "easy"|"medium"|"hard"|"impossible" }` → 创建对局
- `GET /api/games?limit=20` → 最近对局列表
- `GET /api/games/:id` → 读取单局详情
- `POST /api/games/:id/move` `{ x: number, y: number }` → 人类落子，服务器返回 AI 反手及新状态

## 目录速览
```
client/   # React + Vite 前端
server/   # Express + better-sqlite3 后端与落子逻辑
desktop/  # Electron 入口（main & preload）
release/  # 打包产物（已忽略）
```

## 开发小贴士
- 数据库存放于 `server/data/`（已忽略），删除即可清空战绩。
- 桌面模式下，`desktop/preload.js` 会把 API 根路径注入到渲染进程（`window.__GOMOKU_API__`）。
- 构建/发布配置位于根 `package.json` 的 `build` 字段，可按需调整图标、渠道与签名设置。
