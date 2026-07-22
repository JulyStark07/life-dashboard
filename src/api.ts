import type { DashboardData, Transaction } from "./types";
import { normalizeTransaction } from "./utils";

const STORAGE_KEY = "life-dashboard-browser-data";

const defaultData = (): DashboardData => {
  const today = new Date().toISOString().slice(0, 10);
  return {
    tasks: [
      {
        id: "task-1",
        title: "Renovar documentos del seguro",
        description: "Modo navegador — abre Electron para datos en I:",
        status: "backlog",
        dueDate: today,
        priority: "high",
        tags: "casa",
        linkedEventId: null,
        position: 0,
        archived: false
      }
    ],
    calendarEvents: [
      {
        id: "event-1",
        title: "Ejemplo: Pagar alquiler",
        startAt: `${today}T09:00:00`,
        endAt: `${today}T09:30:00`,
        allDay: false,
        notes: "Vista previa en navegador",
        tag: "Personal",
        linkedTaskId: null
      }
    ],
    accounts: [
      {
        id: "acc-1",
        name: "Cuenta corriente",
        type: "checking",
        initialBalance: 1850,
        color: "#3b82f6",
        currency: "EUR",
        isActive: true
      },
      {
        id: "acc-2",
        name: "Ahorro",
        type: "savings",
        initialBalance: 2200,
        color: "#22c55e",
        currency: "EUR",
        isActive: true
      }
    ],
    categories: [
      { id: "cat-food", name: "Comida", type: "expense", monthlyBudget: 400 },
      { id: "cat-salary", name: "Salario", type: "income", monthlyBudget: null }
    ],
    transactions: [
      {
        id: "txn-1",
        amount: 2400,
        type: "income",
        category: "Salario",
        accountId: "acc-1",
        transferToAccountId: null,
        date: today,
        note: "Nómina (demo)",
        isRecurring: true,
        recurrenceRule: "monthly"
      }
    ],
    settings: { currency: "EUR", theme: "dark", locale: "es" }
  };
};

function migrateTransactions(transactions: Transaction[]): Transaction[] {
  return transactions.map((t) => {
    const raw = t as Transaction & { categoryId?: string | null };
    let category = raw.category ?? "";
    if (!category && raw.categoryId) {
      category = raw.categoryId;
    }
    return normalizeTransaction({ ...t, category });
  });
}

function load(): DashboardData {
  const raw = localStorage.getItem(STORAGE_KEY);
  if (!raw) return defaultData();
  try {
    const data = JSON.parse(raw) as DashboardData;
    return { ...data, transactions: migrateTransactions(data.transactions ?? []) };
  } catch {
    return defaultData();
  }
}

function save(data: DashboardData) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
}

export function createBrowserApi() {
  const dbPath = "I:\\life-dashboard\\data\\data.db (usa Electron para guardar aquí)";

  return {
    getAll: async () => ({ ...load(), dbPath }),
    saveAll: async (payload: DashboardData) => {
      save(payload);
      return { ...payload, dbPath };
    },
    exportJson: async () => {
      const blob = new Blob([JSON.stringify(load(), null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "life-dashboard-export.json";
      a.click();
      URL.revokeObjectURL(url);
      return { cancelled: false as const, filePath: "download" };
    },
    importJson: async () => {
      return { cancelled: true as const };
    }
  };
}

export function getLifeDashboardApi() {
  if (window.lifeDashboard) {
    return window.lifeDashboard;
  }
  return createBrowserApi();
}
