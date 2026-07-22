export type View = "home" | "tasks" | "calendar" | "finance" | "settings";
export type TaskStatus = "backlog" | "in_progress" | "done";
export type TransactionKind = "income" | "expense" | "transfer";
export type AccountType = "checking" | "savings" | "cash" | "investment";
export type CategoryType = "income" | "expense";

export interface Task {
  id: string;
  title: string;
  description: string;
  status: TaskStatus;
  dueDate: string | null;
  priority: "low" | "medium" | "high";
  tags: string;
  linkedEventId: string | null;
  position: number;
  archived: boolean;
}

export interface CalendarEvent {
  id: string;
  title: string;
  startAt: string;
  endAt: string;
  allDay: boolean;
  notes: string;
  tag: string;
  linkedTaskId: string | null;
}

export interface Account {
  id: string;
  name: string;
  type: AccountType;
  initialBalance: number;
  color: string;
  currency: "EUR";
  isActive: boolean;
}

export interface Category {
  id: string;
  name: string;
  type: CategoryType;
  monthlyBudget: number | null;
}

export interface Transaction {
  id: string;
  amount: number;
  type: TransactionKind;
  category: string;
  accountId: string;
  transferToAccountId: string | null;
  date: string;
  note: string;
  isRecurring: boolean;
  recurrenceRule: string | null;
}

export interface AppSettings {
  currency: "EUR";
  theme: "dark";
  locale: "es";
}

export interface DashboardData {
  tasks: Task[];
  calendarEvents: CalendarEvent[];
  accounts: Account[];
  categories: Category[];
  transactions: Transaction[];
  settings: AppSettings;
}

export interface DashboardState extends DashboardData {
  dbPath: string;
}
