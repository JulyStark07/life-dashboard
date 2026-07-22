/// <reference types="vite/client" />

import type { DashboardData } from "./types";

declare global {
  interface Window {
    lifeDashboard: {
      getAll: () => Promise<DashboardData & { dbPath: string }>;
      saveAll: (payload: DashboardData) => Promise<DashboardData & { dbPath: string }>;
      exportJson: () => Promise<{ cancelled: true } | { cancelled: false; filePath: string }>;
      importJson: () => Promise<
        | { cancelled: true }
        | { cancelled: false; filePath: string; data: DashboardData; dbPath: string }
      >;
    };
  }
}

export {};
