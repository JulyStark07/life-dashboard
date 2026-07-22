import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import initSqlJs, { type Database, type SqlValue } from "sql.js";
import type {
  Account,
  AppSettings,
  CalendarEvent,
  Category,
  DashboardData,
  Task,
  Transaction
} from "../src/types.js";

export type { DashboardData } from "../src/types.js";

const PRIMARY_BASE = "I:\\life-dashboard";

function ensureDir(dirPath: string) {
  if (!fs.existsSync(dirPath)) {
    fs.mkdirSync(dirPath, { recursive: true });
  }
}

function defaultCategories(): Category[] {
  return [
    { id: "cat-salary", name: "Salario", type: "income", monthlyBudget: null },
    { id: "cat-rent", name: "Alquiler", type: "expense", monthlyBudget: 800 },
    { id: "cat-food", name: "Comida", type: "expense", monthlyBudget: 400 },
    { id: "cat-transport", name: "Transporte", type: "expense", monthlyBudget: 120 },
    { id: "cat-leisure", name: "Ocio", type: "expense", monthlyBudget: 150 },
    { id: "cat-health", name: "Salud", type: "expense", monthlyBudget: 80 },
    { id: "cat-other", name: "Otros", type: "expense", monthlyBudget: 200 }
  ];
}

function defaultAccounts(): Account[] {
  return [
    {
      id: "acc-checking",
      name: "Cuenta corriente",
      type: "checking",
      initialBalance: 1850,
      color: "#3b82f6",
      currency: "EUR",
      isActive: true
    },
    {
      id: "acc-savings",
      name: "Ahorro",
      type: "savings",
      initialBalance: 2200,
      color: "#22c55e",
      currency: "EUR",
      isActive: true
    },
    {
      id: "acc-cash",
      name: "Efectivo",
      type: "cash",
      initialBalance: 270,
      color: "#f59e0b",
      currency: "EUR",
      isActive: true
    }
  ];
}

function defaultData(): DashboardData {
  const today = new Date().toISOString().slice(0, 10);
  const tomorrow = new Date(Date.now() + 86400000).toISOString().slice(0, 10);

  return {
    tasks: [
      {
        id: "task-1",
        title: "Renovar documentos del seguro",
        description: "Subir póliza y configurar recordatorio anual.",
        status: "backlog",
        dueDate: today,
        priority: "high",
        tags: "casa,admin",
        linkedEventId: null,
        position: 0,
        archived: false
      },
      {
        id: "task-2",
        title: "Preparar revisión mensual",
        description: "Resumir gastos, logros y objetivos del mes.",
        status: "in_progress",
        dueDate: null,
        priority: "medium",
        tags: "trabajo",
        linkedEventId: null,
        position: 1,
        archived: false
      },
      {
        id: "task-3",
        title: "Pedir cita dentista",
        description: "Llamar a la clínica y confirmar cobertura.",
        status: "done",
        dueDate: null,
        priority: "low",
        tags: "salud",
        linkedEventId: null,
        position: 2,
        archived: false
      }
    ],
    calendarEvents: [
      {
        id: "event-1",
        title: "Pagar alquiler",
        startAt: `${today}T09:00:00`,
        endAt: `${today}T09:30:00`,
        allDay: false,
        notes: "Transferencia desde cuenta corriente.",
        tag: "Personal",
        linkedTaskId: null
      },
      {
        id: "event-2",
        title: "Sesión de gimnasio",
        startAt: `${tomorrow}T18:30:00`,
        endAt: `${tomorrow}T19:30:00`,
        allDay: false,
        notes: "Día de piernas.",
        tag: "Salud",
        linkedTaskId: null
      }
    ],
    accounts: defaultAccounts(),
    categories: defaultCategories(),
    transactions: [
      {
        id: "txn-1",
        amount: 2400,
        type: "income",
        category: "Salario",
        accountId: "acc-checking",
        transferToAccountId: null,
        date: today,
        note: "Nómina",
        isRecurring: true,
        recurrenceRule: "monthly"
      },
      {
        id: "txn-2",
        amount: 86.45,
        type: "expense",
        category: "Comida",
        accountId: "acc-checking",
        transferToAccountId: null,
        date: today,
        note: "Supermercado",
        isRecurring: false,
        recurrenceRule: null
      },
      {
        id: "txn-3",
        amount: 200,
        type: "transfer",
        category: "",
        accountId: "acc-checking",
        transferToAccountId: "acc-savings",
        date: today,
        note: "Ahorro mensual",
        isRecurring: true,
        recurrenceRule: "monthly"
      }
    ],
    settings: { currency: "EUR", theme: "dark", locale: "es" }
  };
}

function queryAll<T>(db: Database, sql: string): T[] {
  const result = db.exec(sql);
  if (!result.length) return [];
  const { columns, values } = result[0];
  return values.map((row: SqlValue[]) => {
    const obj: Record<string, unknown> = {};
    columns.forEach((col: string, i: number) => {
      obj[col] = row[i];
    });
    return obj as T;
  });
}

function queryOne<T>(db: Database, sql: string): T | undefined {
  return queryAll<T>(db, sql)[0];
}

export class LifeDashboardStore {
  private db: Database;
  private dbPath: string;

  private constructor(db: Database, dbPath: string) {
    this.db = db;
    this.dbPath = dbPath;
  }

  static async create(baseDir: string) {
    const dataDir = path.join(baseDir, "data");
    ensureDir(dataDir);
    const dbPath = path.join(dataDir, "data.db");

    const wasmDir = path.join(
      path.dirname(fileURLToPath(import.meta.url)),
      "..",
      "node_modules",
      "sql.js",
      "dist"
    );
    const SQL = await initSqlJs({
      locateFile: (file) => path.join(wasmDir, file)
    });
    const db = fs.existsSync(dbPath)
      ? new SQL.Database(fs.readFileSync(dbPath))
      : new SQL.Database();

    const store = new LifeDashboardStore(db, dbPath);
    store.initialize();
    return store;
  }

  getDbPath() {
    return this.dbPath;
  }

  private persist() {
    const data = this.db.export();
    fs.writeFileSync(this.dbPath, Buffer.from(data));
  }

  private initialize() {
    this.db.run(`
      CREATE TABLE IF NOT EXISTS settings (
        key TEXT PRIMARY KEY,
        value TEXT NOT NULL
      )
    `);
    this.db.run(`
      CREATE TABLE IF NOT EXISTS accounts (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        type TEXT NOT NULL,
        initial_balance REAL NOT NULL DEFAULT 0,
        color TEXT NOT NULL DEFAULT '#3b82f6',
        currency TEXT NOT NULL DEFAULT 'EUR',
        is_active INTEGER NOT NULL DEFAULT 1,
        created_at TEXT NOT NULL DEFAULT (datetime('now'))
      )
    `);
    this.db.run(`
      CREATE TABLE IF NOT EXISTS categories (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        type TEXT NOT NULL,
        monthly_budget REAL
      )
    `);
    this.db.run(`
      CREATE TABLE IF NOT EXISTS tasks (
        id TEXT PRIMARY KEY,
        title TEXT NOT NULL,
        description TEXT NOT NULL DEFAULT '',
        status TEXT NOT NULL DEFAULT 'backlog',
        priority TEXT NOT NULL DEFAULT 'medium',
        due_date TEXT,
        tags TEXT NOT NULL DEFAULT '',
        linked_event_id TEXT,
        position INTEGER NOT NULL DEFAULT 0,
        archived INTEGER NOT NULL DEFAULT 0,
        created_at TEXT NOT NULL DEFAULT (datetime('now'))
      )
    `);
    this.db.run(`
      CREATE TABLE IF NOT EXISTS events (
        id TEXT PRIMARY KEY,
        title TEXT NOT NULL,
        start_at TEXT NOT NULL,
        end_at TEXT NOT NULL,
        all_day INTEGER NOT NULL DEFAULT 0,
        notes TEXT NOT NULL DEFAULT '',
        tag TEXT NOT NULL DEFAULT 'Personal',
        linked_task_id TEXT,
        created_at TEXT NOT NULL DEFAULT (datetime('now'))
      )
    `);
    this.db.run(`
      CREATE TABLE IF NOT EXISTS transactions (
        id TEXT PRIMARY KEY,
        amount REAL NOT NULL,
        type TEXT NOT NULL,
        category TEXT NOT NULL DEFAULT '',
        account_id TEXT NOT NULL,
        transfer_to_account_id TEXT,
        date TEXT NOT NULL,
        note TEXT NOT NULL DEFAULT '',
        is_recurring INTEGER NOT NULL DEFAULT 0,
        recurrence_rule TEXT,
        created_at TEXT NOT NULL DEFAULT (datetime('now'))
      )
    `);
    this.migrateTransactionCategory();

    const count = queryOne<{ c: number }>(this.db, "SELECT COUNT(*) AS c FROM accounts")?.c ?? 0;
    if (count === 0) {
      this.replaceAll(defaultData());
    }
  }

  private migrateTransactionCategory() {
    const cols = queryAll<{ name: string }>(this.db, "PRAGMA table_info(transactions)");
    const hasCategory = cols.some((c) => c.name === "category");
    const hasCategoryId = cols.some((c) => c.name === "category_id");

    if (!hasCategory) {
      this.db.run(`ALTER TABLE transactions ADD COLUMN category TEXT NOT NULL DEFAULT ''`);
    }

    if (hasCategoryId) {
      const cats = queryAll<{ id: string; name: string }>(
        this.db,
        "SELECT id, name FROM categories"
      );
      const catMap = new Map(cats.map((c) => [c.id, c.name]));
      const rows = queryAll<{ id: string; category_id: string | null; category: string }>(
        this.db,
        "SELECT id, category_id, category FROM transactions"
      );
      for (const row of rows) {
        if (!row.category && row.category_id) {
          const name = catMap.get(row.category_id) ?? row.category_id;
          this.db.run(
            `UPDATE transactions SET category = '${name.replace(/'/g, "''")}' WHERE id = '${row.id}'`
          );
        }
      }
    }
  }

  private getSetting(key: string) {
    const row = queryOne<{ value: string }>(
      this.db,
      `SELECT value FROM settings WHERE key = '${key.replace(/'/g, "''")}'`
    );
    return row?.value ?? null;
  }

  private setSetting(key: string, value: string) {
    this.db.run(
      `INSERT INTO settings (key, value) VALUES ('${key.replace(/'/g, "''")}', '${value.replace(/'/g, "''")}')
       ON CONFLICT(key) DO UPDATE SET value = excluded.value`
    );
  }

  getAll(): DashboardData {
    const settings = JSON.parse(
      this.getSetting("app_settings") ?? JSON.stringify(defaultData().settings)
    ) as AppSettings;

    const accounts = queryAll<Omit<Account, "isActive"> & { isActive: number }>(
      this.db,
      "SELECT id, name, type, initial_balance AS initialBalance, color, currency, is_active AS isActive FROM accounts ORDER BY created_at"
    ).map((row) => ({ ...row, isActive: Boolean(row.isActive) })) as Account[];

    const categories = queryAll<Category>(
      this.db,
      "SELECT id, name, type, monthly_budget AS monthlyBudget FROM categories ORDER BY name"
    );

    const tasks = queryAll<Omit<Task, "archived"> & { archived: number }>(
      this.db,
      `SELECT id, title, description, status, priority, due_date AS dueDate, tags,
       linked_event_id AS linkedEventId, position, archived FROM tasks ORDER BY position`
    ).map((row) => ({ ...row, archived: Boolean(row.archived) })) as Task[];

    const calendarEvents = queryAll<Omit<CalendarEvent, "allDay"> & { allDay: number }>(
      this.db,
      `SELECT id, title, start_at AS startAt, end_at AS endAt, all_day AS allDay, notes, tag,
       linked_task_id AS linkedTaskId FROM events ORDER BY start_at`
    ).map((row) => ({ ...row, allDay: Boolean(row.allDay) })) as CalendarEvent[];

    const transactions = queryAll<Omit<Transaction, "isRecurring"> & { isRecurring: number }>(
      this.db,
      `SELECT id, amount, type, category, account_id AS accountId,
       transfer_to_account_id AS transferToAccountId, date, note,
       is_recurring AS isRecurring, recurrence_rule AS recurrenceRule FROM transactions ORDER BY date DESC`
    ).map((row) => ({
      ...(row as Omit<Transaction, "isRecurring" | "category"> & { isRecurring: number; category?: string | null }),
      category: typeof row.category === "string" ? row.category : "",
      isRecurring: Boolean((row as { isRecurring: number }).isRecurring)
    })) as Transaction[];

    return { tasks, calendarEvents, accounts, categories, transactions, settings };
  }

  replaceAll(payload: DashboardData) {
    this.db.run("BEGIN");
    try {
      this.db.run("DELETE FROM tasks");
      this.db.run("DELETE FROM events");
      this.db.run("DELETE FROM accounts");
      this.db.run("DELETE FROM categories");
      this.db.run("DELETE FROM transactions");

      for (const a of payload.accounts) {
        this.db.run(
          `INSERT INTO accounts (id, name, type, initial_balance, color, currency, is_active)
           VALUES ('${a.id}', '${a.name.replace(/'/g, "''")}', '${a.type}', ${a.initialBalance},
           '${a.color}', '${a.currency}', ${a.isActive ? 1 : 0})`
        );
      }

      for (const c of payload.categories) {
        this.db.run(
          `INSERT INTO categories (id, name, type, monthly_budget)
           VALUES ('${c.id}', '${c.name.replace(/'/g, "''")}', '${c.type}', ${c.monthlyBudget ?? "NULL"})`
        );
      }

      for (const t of payload.tasks) {
        this.db.run(
          `INSERT INTO tasks (id, title, description, status, priority, due_date, tags, linked_event_id, position, archived)
           VALUES ('${t.id}', '${t.title.replace(/'/g, "''")}', '${t.description.replace(/'/g, "''")}',
           '${t.status}', '${t.priority}', ${t.dueDate ? `'${t.dueDate}'` : "NULL"},
           '${t.tags.replace(/'/g, "''")}', ${t.linkedEventId ? `'${t.linkedEventId}'` : "NULL"},
           ${t.position}, ${t.archived ? 1 : 0})`
        );
      }

      for (const e of payload.calendarEvents) {
        this.db.run(
          `INSERT INTO events (id, title, start_at, end_at, all_day, notes, tag, linked_task_id)
           VALUES ('${e.id}', '${e.title.replace(/'/g, "''")}', '${e.startAt}', '${e.endAt}',
           ${e.allDay ? 1 : 0}, '${e.notes.replace(/'/g, "''")}', '${e.tag.replace(/'/g, "''")}',
           ${e.linkedTaskId ? `'${e.linkedTaskId}'` : "NULL"})`
        );
      }

      for (const t of payload.transactions) {
        this.db.run(
          `INSERT INTO transactions (id, amount, type, category, account_id, transfer_to_account_id, date, note, is_recurring, recurrence_rule)
           VALUES ('${t.id}', ${t.amount}, '${t.type}',
           '${(t.category ?? "").replace(/'/g, "''")}', '${t.accountId}',
           ${t.transferToAccountId ? `'${t.transferToAccountId}'` : "NULL"}, '${t.date}',
           '${t.note.replace(/'/g, "''")}', ${t.isRecurring ? 1 : 0},
           ${t.recurrenceRule ? `'${t.recurrenceRule}'` : "NULL"})`
        );
      }

      this.setSetting("app_settings", JSON.stringify(payload.settings));
      this.db.run("COMMIT");
    } catch (error) {
      this.db.run("ROLLBACK");
      throw error;
    }

    this.persist();
    return this.getAll();
  }

  exportJson() {
    return JSON.stringify(this.getAll(), null, 2);
  }
}

export function resolveBaseDir() {
  if (process.env.LIFE_DASHBOARD_DATA_DIR) {
    return process.env.LIFE_DASHBOARD_DATA_DIR;
  }
  ensureDir(path.join(PRIMARY_BASE, "data"));
  return PRIMARY_BASE;
}
