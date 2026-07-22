import type { Account, CalendarEvent, Category, Task, Transaction } from "./types";

const LOCALE = "es-ES";

export function formatCurrency(value: number) {
  return new Intl.NumberFormat(LOCALE, {
    style: "currency",
    currency: "EUR"
  }).format(value);
}

export function formatDate(value: string) {
  return new Date(value).toLocaleDateString(LOCALE, {
    weekday: "short",
    month: "short",
    day: "numeric"
  });
}

export function formatTime(iso: string) {
  if (!iso.includes("T")) return "";
  return new Date(iso).toLocaleTimeString(LOCALE, { hour: "2-digit", minute: "2-digit" });
}

export function formatDateTime(startAt: string, allDay: boolean) {
  if (allDay) return `${formatDate(startAt.slice(0, 10))} · Todo el día`;
  return `${formatDate(startAt.slice(0, 10))} · ${formatTime(startAt)}`;
}

export function todayIso() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function isFutureDate(date: string, asOf: string = todayIso()) {
  return date.slice(0, 10) > asOf;
}

export function isPastOrToday(date: string, asOf: string = todayIso()) {
  return date.slice(0, 10) <= asOf;
}

export function upcomingEvents(events: CalendarEvent[]) {
  const now = new Date().toISOString();
  return [...events]
    .filter((e) => e.startAt >= now.slice(0, 10) || e.startAt >= now)
    .sort((a, b) => a.startAt.localeCompare(b.startAt));
}

export function taskCounts(tasks: Task[]) {
  const active = tasks.filter((t) => !t.archived);
  return {
    backlog: active.filter((t) => t.status === "backlog").length,
    inProgress: active.filter((t) => t.status === "in_progress").length,
    done: active.filter((t) => t.status === "done").length,
    overdue: active.filter((t) => t.dueDate && t.dueDate < todayIso() && t.status !== "done").length
  };
}

export function todayTasks(tasks: Task[]) {
  const today = todayIso();
  return tasks
    .filter((t) => !t.archived && (t.dueDate === today || t.status === "in_progress"))
    .sort((a, b) => (a.dueDate ?? "").localeCompare(b.dueDate ?? ""))
    .slice(0, 5);
}

/** Saldo real: solo movimientos con fecha <= hoy (o asOfDate). Los futuros no restan/suman todavía. */
export function accountBalance(
  accountId: string,
  account: Account,
  transactions: Transaction[],
  asOfDate: string = todayIso()
) {
  let balance = account.initialBalance;
  for (const txn of transactions) {
    if (!isPastOrToday(txn.date, asOfDate)) continue;
    if (txn.accountId === accountId) {
      if (txn.type === "income") balance += txn.amount;
      else if (txn.type === "expense" || txn.type === "transfer") balance -= txn.amount;
    }
    if (txn.type === "transfer" && txn.transferToAccountId === accountId) {
      balance += txn.amount;
    }
  }
  return balance;
}

/** Saldo proyectado: incluye también gastos/ingresos/transferencias futuros. */
export function accountBalanceProjected(
  accountId: string,
  account: Account,
  transactions: Transaction[]
) {
  return accountBalance(accountId, account, transactions, "9999-12-31");
}

export function netWorth(
  accounts: Account[],
  transactions: Transaction[],
  asOfDate: string = todayIso()
) {
  return accounts
    .filter((a) => a.isActive)
    .reduce((sum, account) => sum + accountBalance(account.id, account, transactions, asOfDate), 0);
}

export function netWorthProjected(accounts: Account[], transactions: Transaction[]) {
  return netWorth(accounts, transactions, "9999-12-31");
}

export function futureTransactions(transactions: Transaction[], asOfDate: string = todayIso()) {
  return [...transactions]
    .filter((t) => isFutureDate(t.date, asOfDate))
    .sort((a, b) => a.date.localeCompare(b.date));
}

export function futureImpactSummary(transactions: Transaction[], asOfDate: string = todayIso()) {
  let upcomingIncome = 0;
  let upcomingExpenses = 0;
  for (const txn of futureTransactions(transactions, asOfDate)) {
    if (txn.type === "income") upcomingIncome += txn.amount;
    else if (txn.type === "expense") upcomingExpenses += txn.amount;
  }
  return {
    upcomingIncome,
    upcomingExpenses,
    net: upcomingIncome - upcomingExpenses,
    count: futureTransactions(transactions, asOfDate).length
  };
}

export function monthlyCashflow(transactions: Transaction[]) {
  const buckets = new Map<string, { month: string; income: number; expenses: number }>();

  for (const txn of transactions) {
    if (txn.type === "transfer") continue;
    const month = txn.date.slice(0, 7);
    const current = buckets.get(month) ?? { month, income: 0, expenses: 0 };
    if (txn.type === "income") current.income += txn.amount;
    else if (txn.type === "expense") current.expenses += txn.amount;
    buckets.set(month, current);
  }

  return [...buckets.values()].sort((a, b) => a.month.localeCompare(b.month));
}

export function weeklyCashflow(transactions: Transaction[], yearMonth: string) {
  const weeks = [
    { week: "Sem 1", income: 0, expenses: 0 },
    { week: "Sem 2", income: 0, expenses: 0 },
    { week: "Sem 3", income: 0, expenses: 0 },
    { week: "Sem 4", income: 0, expenses: 0 }
  ];

  for (const txn of transactions) {
    if (txn.type === "transfer" || !txn.date.startsWith(yearMonth)) continue;
    const day = Number(txn.date.slice(8, 10));
    const idx = Math.min(Math.floor((day - 1) / 7), 3);
    if (txn.type === "income") weeks[idx].income += txn.amount;
    else weeks[idx].expenses += txn.amount;
  }

  return weeks;
}

export function monthSummary(transactions: Transaction[], yearMonth: string) {
  let income = 0;
  let expenses = 0;
  for (const txn of transactions) {
    if (!txn.date.startsWith(yearMonth) || txn.type === "transfer") continue;
    if (txn.type === "income") income += txn.amount;
    else expenses += txn.amount;
  }
  return { income, expenses, net: income - expenses };
}

export function categorySpent(categoryName: string, transactions: Transaction[], yearMonth: string) {
  if (!categoryName.trim()) return 0;
  return transactions
    .filter(
      (t) =>
        (t.category ?? "").toLowerCase() === categoryName.toLowerCase() &&
        t.type === "expense" &&
        t.date.startsWith(yearMonth)
    )
    .reduce((s, t) => s + t.amount, 0);
}

export function uniqueCategories(transactions: Transaction[], categories: Category[]) {
  const names = new Set<string>();
  for (const c of categories) names.add(c.name);
  for (const t of transactions) {
    const cat = (t.category ?? "").trim();
    if (cat) names.add(cat);
  }
  return [...names].sort((a, b) => a.localeCompare(b, "es"));
}

export function normalizeTransaction(txn: Transaction): Transaction {
  return {
    ...txn,
    category: typeof txn.category === "string" ? txn.category : "",
    note: txn.note ?? "",
    date: txn.date ?? "",
    amount: Number(txn.amount) || 0,
    isRecurring: Boolean(txn.isRecurring)
  };
}

export function parseTags(tags: string) {
  return tags
    .split(",")
    .map((t) => t.trim())
    .filter(Boolean);
}

export function accountTypeLabel(type: Account["type"]) {
  const labels: Record<Account["type"], string> = {
    checking: "Corriente",
    savings: "Ahorro",
    cash: "Efectivo",
    investment: "Inversión"
  };
  return labels[type];
}

export function priorityLabel(p: Task["priority"]) {
  const labels = { low: "Baja", medium: "Media", high: "Alta" };
  return labels[p];
}

export function statusLabel(s: Task["status"]) {
  const labels = { backlog: "Backlog", in_progress: "En progreso", done: "Hecho" };
  return labels[s];
}

export function monthProgress() {
  const now = new Date();
  const daysInMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
  return Math.round((now.getDate() / daysInMonth) * 100);
}

export function currentYearMonth() {
  return todayIso().slice(0, 7);
}
