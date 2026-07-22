import { contextBridge, ipcRenderer } from "electron";
import type { DashboardData } from "./db.js";

contextBridge.exposeInMainWorld("lifeDashboard", {
  getAll: () => ipcRenderer.invoke("life-dashboard:get-all") as Promise<DashboardData & { dbPath: string }>,
  saveAll: (payload: DashboardData) =>
    ipcRenderer.invoke("life-dashboard:save-all", payload) as Promise<DashboardData & { dbPath: string }>,
  exportJson: () =>
    ipcRenderer.invoke("life-dashboard:export-json") as Promise<
      { cancelled: true } | { cancelled: false; filePath: string }
    >,
  importJson: () =>
    ipcRenderer.invoke("life-dashboard:import-json") as Promise<
      | { cancelled: true }
      | { cancelled: false; filePath: string; data: DashboardData; dbPath: string }
    >
});
