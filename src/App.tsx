import { useEffect, useMemo, useRef, useState } from "react";
import Sidebar from "./components/Sidebar";
import CalendarPage from "./pages/CalendarPage";
import FinancePage from "./pages/FinancePage";
import HomePage from "./pages/HomePage";
import SettingsPage from "./pages/SettingsPage";
import TasksPage from "./pages/TasksPage";
import { getLifeDashboardApi } from "./api";
import type { DashboardData, DashboardState, View } from "./types";
import { normalizeTransaction } from "./utils";

function normalizeData(data: DashboardData & { dbPath: string }): DashboardState {
  return {
    ...data,
    transactions: data.transactions.map(normalizeTransaction)
  };
}

const emptyState: DashboardState = {
  tasks: [],
  calendarEvents: [],
  accounts: [],
  categories: [],
  transactions: [],
  settings: { currency: "EUR", theme: "dark", locale: "es" },
  dbPath: "I:\\life-dashboard\\data\\data.db"
};

export default function App() {
  const [state, setState] = useState<DashboardState>(emptyState);
  const [activeView, setActiveView] = useState<View>("home");
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("Cargando datos...");
  const skipFirstSave = useRef(true);

  useEffect(() => {
    const api = getLifeDashboardApi();
    void api
      .getAll()
      .then((data) => {
        setState(normalizeData(data));
        setMessage(
          window.lifeDashboard
            ? `Datos en ${data.dbPath}`
            : `Vista previa (navegador) — ejecuta Electron para guardar en I:`
        );
      })
      .catch((error: unknown) => {
        setMessage(`Error al cargar: ${String(error)}`);
      })
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (loading) return;
    if (skipFirstSave.current) {
      skipFirstSave.current = false;
      return;
    }

    const payload: DashboardData = {
      tasks: state.tasks,
      calendarEvents: state.calendarEvents,
      accounts: state.accounts,
      categories: state.categories,
      transactions: state.transactions,
      settings: state.settings
    };

    const api = getLifeDashboardApi();
    void api
      .saveAll(payload)
      .then((data) => {
        setState((prev) => ({ ...prev, dbPath: data.dbPath }));
        setMessage(`Guardado en ${data.dbPath}`);
      })
      .catch((error: unknown) => {
        setMessage(`Error al guardar: ${String(error)}`);
      });
  }, [
    loading,
    state.tasks,
    state.calendarEvents,
    state.accounts,
    state.categories,
    state.transactions,
    state.settings
  ]);

  const navigate = (view: View) => setActiveView(view);

  const content = useMemo(() => {
    if (loading) {
      return <div className="panel">Cargando dashboard local...</div>;
    }

    switch (activeView) {
      case "home":
        return <HomePage state={state} onNavigate={navigate} />;
      case "tasks":
        return (
          <TasksPage
            tasks={state.tasks}
            events={state.calendarEvents}
            setTasks={(tasks) => setState((prev) => ({ ...prev, tasks }))}
            setEvents={(calendarEvents) => setState((prev) => ({ ...prev, calendarEvents }))}
          />
        );
      case "calendar":
        return (
          <CalendarPage
            events={state.calendarEvents}
            tasks={state.tasks}
            setEvents={(calendarEvents) => setState((prev) => ({ ...prev, calendarEvents }))}
            setTasks={(tasks) => setState((prev) => ({ ...prev, tasks }))}
          />
        );
      case "finance":
        return (
          <FinancePage
            accounts={state.accounts}
            categories={state.categories}
            transactions={state.transactions}
            setAccounts={(accounts) => setState((prev) => ({ ...prev, accounts }))}
            setCategories={(categories) => setState((prev) => ({ ...prev, categories }))}
            setTransactions={(transactions) => setState((prev) => ({ ...prev, transactions }))}
          />
        );
      case "settings":
        return (
          <SettingsPage
            state={state}
            onImport={(nextState) => {
              skipFirstSave.current = true;
              setState(nextState);
              setMessage(`Importado desde ${nextState.dbPath}`);
            }}
          />
        );
      default:
        return null;
    }
  }, [activeView, loading, state]);

  return (
    <div className="app-shell">
      <Sidebar activeView={activeView} onSelect={setActiveView} />
      <main className="main-content">
        <header className="main-header">
          <div>
            <h1>Life Dashboard</h1>
            <p>Tu centro de mando personal: agenda, tareas y finanzas en un solo lugar.</p>
          </div>
          <div className="status-pill">{message}</div>
        </header>
        {content}
      </main>
    </div>
  );
}
