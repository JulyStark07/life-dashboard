import { app, BrowserWindow, dialog, ipcMain } from "electron";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { LifeDashboardStore, resolveBaseDir, type DashboardData } from "./db.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const isDev = !app.isPackaged;

let store: LifeDashboardStore;

async function createWindow() {
  const win = new BrowserWindow({
    width: 1440,
    height: 960,
    minWidth: 1024,
    minHeight: 700,
    backgroundColor: "#0f1117",
    title: "Life Dashboard",
    webPreferences: {
      preload: path.join(__dirname, "preload.js"),
      contextIsolation: true,
      nodeIntegration: false
    }
  });

  if (isDev) {
    await win.loadURL("http://127.0.0.1:5173");
  } else {
    await win.loadFile(path.join(app.getAppPath(), "dist", "index.html"));
  }
}

app.whenReady().then(async () => {
  const baseDir = resolveBaseDir();
  store = await LifeDashboardStore.create(baseDir);

  ipcMain.handle("life-dashboard:get-all", () => ({
    ...store.getAll(),
    dbPath: store.getDbPath()
  }));

  ipcMain.handle("life-dashboard:save-all", (_event, payload: DashboardData) => ({
    ...store.replaceAll(payload),
    dbPath: store.getDbPath()
  }));

  ipcMain.handle("life-dashboard:export-json", async () => {
    const baseDir = resolveBaseDir();
    const defaultPath = path.join(baseDir, "data", "life-dashboard-export.json");
    const result = await dialog.showSaveDialog({
      defaultPath,
      filters: [{ name: "JSON", extensions: ["json"] }]
    });

    if (result.canceled || !result.filePath) {
      return { cancelled: true };
    }

    await import("node:fs/promises").then((fs) =>
      fs.writeFile(result.filePath, store.exportJson(), "utf8")
    );

    return { cancelled: false, filePath: result.filePath };
  });

  ipcMain.handle("life-dashboard:import-json", async () => {
    const result = await dialog.showOpenDialog({
      properties: ["openFile"],
      filters: [{ name: "JSON", extensions: ["json"] }]
    });

    if (result.canceled || result.filePaths.length === 0) {
      return { cancelled: true };
    }

    const filePath = result.filePaths[0];
    const content = await import("node:fs/promises").then((fs) => fs.readFile(filePath, "utf8"));
    const parsed = JSON.parse(content) as DashboardData;
    const data = store.replaceAll(parsed);
    return { cancelled: false, filePath, data, dbPath: store.getDbPath() };
  });

  await createWindow();

  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      void createWindow();
    }
  });
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") {
    app.quit();
  }
});
