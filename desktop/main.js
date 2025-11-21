const path = require("path");
const { app, BrowserWindow } = require("electron");

let mainWindow;
let serverInstance;
let apiPort = 4000;

async function startInternalServer() {
  const { default: getPort } = await import("get-port")
  const userDataPath = app.getPath("userData");
  process.env.GOMOKU_DB_PATH = path.join(userDataPath, "gomoku.db");

  const { createApp } = require(path.join(__dirname, "..", "server", "dist", "app.js"));
  const expressApp = createApp();
  apiPort = await getPort({ port: 4000 });

  return new Promise((resolve, reject) => {
    const server = expressApp.listen(apiPort, () => {
      serverInstance = server;
      resolve(server);
    });
    server.on("error", reject);
  });
}

async function createWindow() {
  const isDev = !!process.env.ELECTRON_DEV;

  if (!isDev) {
    await startInternalServer();
  } else {
    apiPort = 4000;
  }

  const apiBase = `http://localhost:${apiPort}/api`;
  process.env.GOMOKU_API_BASE = apiBase;

  mainWindow = new BrowserWindow({
    width: 1200,
    height: 900,
    webPreferences: {
      preload: path.join(__dirname, "preload.js"),
      contextIsolation: true,
      nodeIntegration: false,
    },
    title: "Gomoku Studio",
  });

  if (isDev) {
    await mainWindow.loadURL("http://localhost:5173/");
    mainWindow.webContents.openDevTools({ mode: "detach" });
  } else {
    const indexPath = path.join(__dirname, "..", "client", "dist", "index.html");
    await mainWindow.loadFile(indexPath);
  }
}

app.whenReady().then(createWindow).catch((err) => {
  // eslint-disable-next-line no-console
  console.error("Failed to start app", err);
  app.quit();
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") {
    app.quit();
  }
});

app.on("quit", () => {
  if (serverInstance) {
    serverInstance.close();
  }
});
