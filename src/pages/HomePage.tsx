import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from "recharts";
import StatCard from "../components/StatCard";
import type { DashboardState, View } from "../types";
import {
  accountBalance,
  accountBalanceProjected,
  accountTypeLabel,
  currentYearMonth,
  formatCurrency,
  formatDateTime,
  futureImpactSummary,
  monthProgress,
  monthSummary,
  netWorth,
  netWorthProjected,
  taskCounts,
  todayIso,
  todayTasks,
  upcomingEvents
} from "../utils";

interface HomePageProps {
  state: DashboardState;
  onNavigate: (view: View) => void;
}

export default function HomePage({ state, onNavigate }: HomePageProps) {
  const counts = taskCounts(state.tasks);
  const events = upcomingEvents(state.calendarEvents).slice(0, 5);
  const tasksToday = todayTasks(state.tasks);
  const ym = currentYearMonth();
  const summary = monthSummary(state.transactions, ym);
  const activeAccounts = state.accounts.filter((a) => a.isActive);
  const today = todayIso();
  const patrimony = netWorth(state.accounts, state.transactions, today);
  const projected = netWorthProjected(state.accounts, state.transactions);
  const future = futureImpactSummary(state.transactions, today);
  const weeklyData = [
    { name: "Ingresos", value: summary.income, fill: "#22c55e" },
    { name: "Gastos", value: summary.expenses, fill: "#ef4444" }
  ];

  return (
    <div className="page-grid">
      <section className="quick-actions">
        <button className="primary-button" onClick={() => onNavigate("calendar")}>
          + Evento
        </button>
        <button className="primary-button" onClick={() => onNavigate("tasks")}>
          + Tarea
        </button>
        <button className="ghost-button" onClick={() => onNavigate("finance")}>
          + Gasto / Ingreso
        </button>
        <button className="ghost-button" onClick={() => onNavigate("finance")}>
          ⇄ Transferencia
        </button>
      </section>

      <section className="stats-grid">
        <StatCard
          label="Saldo real hoy"
          value={formatCurrency(patrimony)}
          hint={`A ${today} · solo movimientos hasta hoy`}
        />
        <StatCard
          label="Proyectado"
          value={formatCurrency(projected)}
          hint={
            future.count
              ? `${future.count} futuros · neto ${future.net >= 0 ? "+" : ""}${formatCurrency(future.net)}`
              : "Sin movimientos futuros"
          }
        />
        <StatCard
          label="Tareas vencidas"
          value={String(counts.overdue)}
          hint={counts.overdue > 0 ? "Requieren atención" : "Al día"}
          alert={counts.overdue > 0}
        />
        <StatCard label="Eventos próximos" value={String(events.length)} hint="En tu agenda" />
      </section>

      <section className="panel">
        <div className="section-heading">
          <h3>Resumen financiero del mes</h3>
          <span className="muted">{monthProgress()}% del mes transcurrido</span>
        </div>
        <div className="finance-summary-row">
          <div>
            <span className="income-text">Ingresos: +{formatCurrency(summary.income)}</span>
            <div className="progress-bar">
              <div className="progress-fill income" style={{ width: "100%" }} />
            </div>
          </div>
          <div>
            <span className="expense-text">Gastos: -{formatCurrency(summary.expenses)}</span>
            <div className="progress-bar">
              <div
                className="progress-fill expense"
                style={{
                  width: summary.income
                    ? `${Math.min(100, (summary.expenses / summary.income) * 100)}%`
                    : "0%"
                }}
              />
            </div>
          </div>
          <strong className={summary.net >= 0 ? "income-text" : "expense-text"}>
            Saldo mes: {summary.net >= 0 ? "+" : ""}
            {formatCurrency(summary.net)}
          </strong>
        </div>
        <div className="chart-wrap chart-small">
          <ResponsiveContainer width="100%" height={120}>
            <BarChart data={weeklyData} layout="vertical">
              <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
              <XAxis type="number" stroke="#cbd5e1" />
              <YAxis type="category" dataKey="name" stroke="#cbd5e1" width={80} />
              <Tooltip formatter={(v: number) => formatCurrency(v)} />
              <Bar dataKey="value" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </section>

      <div className="home-columns">
        <section className="panel">
          <div className="section-heading">
            <h3>Hoy en agenda</h3>
            <button className="ghost-button small" onClick={() => onNavigate("calendar")}>
              Ver agenda
            </button>
          </div>
          <div className="stack-list">
            {events.length === 0 ? (
              <p className="muted">No hay eventos próximos.</p>
            ) : (
              events.map((event) => (
                <article key={event.id} className="list-item">
                  <div>
                    <strong>{event.title}</strong>
                    <div className="muted">{formatDateTime(event.startAt, event.allDay)}</div>
                  </div>
                  <span className="tag tag-amber">{event.tag}</span>
                </article>
              ))
            )}
          </div>
        </section>

        <section className="panel">
          <div className="section-heading">
            <h3>Tareas de hoy</h3>
            <button className="ghost-button small" onClick={() => onNavigate("tasks")}>
              Ver Kanban
            </button>
          </div>
          <div className="stack-list">
            {tasksToday.length === 0 ? (
              <p className="muted">Sin tareas para hoy.</p>
            ) : (
              tasksToday.map((task) => (
                <article key={task.id} className="list-item">
                  <div>
                    <strong>{task.title}</strong>
                    <div className="muted">{task.status === "in_progress" ? "En progreso" : task.dueDate}</div>
                  </div>
                  <span className={`tag priority-${task.priority}`}>{task.priority}</span>
                </article>
              ))
            )}
          </div>
        </section>
      </div>

      <section className="panel">
        <div className="section-heading">
          <h3>Saldos reales por cuenta</h3>
          <span className="muted">{formatCurrency(patrimony)} hoy</span>
        </div>
        <div className="account-cards">
          {activeAccounts.map((account) => {
            const balance = accountBalance(account.id, account, state.transactions, today);
            const projectedBalance = accountBalanceProjected(account.id, account, state.transactions);
            const delta = projectedBalance - balance;
            return (
              <article key={account.id} className="account-card" style={{ borderColor: account.color }}>
                <strong>{account.name}</strong>
                <span className="muted">{accountTypeLabel(account.type)}</span>
                <strong className="account-balance">{formatCurrency(balance)}</strong>
                <span className="muted tiny">
                  Real hoy
                  {delta !== 0
                    ? ` · proyectado ${formatCurrency(projectedBalance)} (${delta >= 0 ? "+" : ""}${formatCurrency(delta)})`
                    : ""}
                </span>
              </article>
            );
          })}
        </div>
      </section>
    </div>
  );
}
