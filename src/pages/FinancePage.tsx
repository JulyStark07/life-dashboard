import { useMemo, useState } from "react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import ActionButtons from "../components/ActionButtons";
import type { Account, Category, Transaction } from "../types";
import {
  accountBalance,
  accountBalanceProjected,
  accountTypeLabel,
  categorySpent,
  currentYearMonth,
  formatCurrency,
  formatDate,
  futureImpactSummary,
  futureTransactions,
  isFutureDate,
  monthlyCashflow,
  netWorth,
  netWorthProjected,
  todayIso,
  uniqueCategories,
  weeklyCashflow
} from "../utils";

interface FinancePageProps {
  accounts: Account[];
  categories: Category[];
  transactions: Transaction[];
  setAccounts: (accounts: Account[]) => void;
  setCategories: (categories: Category[]) => void;
  setTransactions: (transactions: Transaction[]) => void;
}

type AccountForm = {
  name: string;
  type: Account["type"];
  initialBalance: string;
  color: string;
};

type TransactionForm = {
  date: string;
  note: string;
  amount: string;
  type: Transaction["type"];
  category: string;
  accountId: string;
  transferToAccountId: string;
  isRecurring: boolean;
  recurrenceRule: string;
};

export default function FinancePage({
  accounts,
  categories,
  transactions,
  setAccounts,
  setCategories,
  setTransactions
}: FinancePageProps) {
  const activeAccounts = accounts.filter((a) => a.isActive);
  const ym = currentYearMonth();

  const [accountFilter, setAccountFilter] = useState("");
  const [editingAccountId, setEditingAccountId] = useState<string | null>(null);
  const [editingTxnId, setEditingTxnId] = useState<string | null>(null);
  const [accountForm, setAccountForm] = useState<AccountForm>({
    name: "",
    type: "checking",
    initialBalance: "0",
    color: "#3b82f6"
  });
  const [txForm, setTxForm] = useState<TransactionForm>({
    date: todayIso(),
    note: "",
    amount: "",
    type: "expense",
    category: "",
    accountId: activeAccounts[0]?.id ?? "",
    transferToAccountId: activeAccounts[1]?.id ?? "",
    isRecurring: false,
    recurrenceRule: "monthly"
  });

  const categorySuggestions = useMemo(
    () => uniqueCategories(transactions, categories),
    [transactions, categories]
  );

  const filteredTx = useMemo(() => {
    if (!accountFilter) return transactions;
    return transactions.filter(
      (t) => t.accountId === accountFilter || t.transferToAccountId === accountFilter
    );
  }, [transactions, accountFilter]);

  const cashflowMonthly = useMemo(() => monthlyCashflow(filteredTx), [filteredTx]);
  const cashflowWeekly = useMemo(() => weeklyCashflow(filteredTx, ym), [filteredTx, ym]);
  const today = todayIso();
  const patrimony = netWorth(accounts, transactions, today);
  const projected = netWorthProjected(accounts, transactions);
  const future = futureImpactSummary(transactions, today);
  const upcoming = useMemo(() => futureTransactions(transactions, today).slice(0, 10), [transactions, today]);

  function resetAccountForm() {
    setAccountForm({ name: "", type: "checking", initialBalance: "0", color: "#3b82f6" });
    setEditingAccountId(null);
  }

  function saveAccount() {
    if (!accountForm.name.trim()) return;

    if (editingAccountId) {
      setAccounts(
        accounts.map((a) =>
          a.id === editingAccountId
            ? {
                ...a,
                name: accountForm.name.trim(),
                type: accountForm.type,
                initialBalance: Number(accountForm.initialBalance) || 0,
                color: accountForm.color
              }
            : a
        )
      );
    } else {
      setAccounts([
        ...accounts,
        {
          id: crypto.randomUUID(),
          name: accountForm.name.trim(),
          type: accountForm.type,
          initialBalance: Number(accountForm.initialBalance) || 0,
          color: accountForm.color,
          currency: "EUR",
          isActive: true
        }
      ]);
    }
    resetAccountForm();
  }

  function startEditAccount(account: Account) {
    setEditingAccountId(account.id);
    setAccountForm({
      name: account.name,
      type: account.type,
      initialBalance: String(account.initialBalance),
      color: account.color
    });
  }

  function deleteAccount(id: string) {
    const hasMovements = transactions.some(
      (t) => t.accountId === id || t.transferToAccountId === id
    );
    if (hasMovements) {
      if (!confirm("Esta cuenta tiene movimientos. ¿Archivarla en lugar de borrarla?")) return;
      setAccounts(accounts.map((a) => (a.id === id ? { ...a, isActive: false } : a)));
    } else {
      if (!confirm("¿Eliminar esta cuenta permanentemente?")) return;
      setAccounts(accounts.filter((a) => a.id !== id));
    }
    if (editingAccountId === id) resetAccountForm();
    if (accountFilter === id) setAccountFilter("");
  }

  function resetTxForm() {
    setTxForm({
      date: todayIso(),
      note: "",
      amount: "",
      type: "expense",
      category: "",
      accountId: activeAccounts[0]?.id ?? "",
      transferToAccountId: activeAccounts[1]?.id ?? "",
      isRecurring: false,
      recurrenceRule: "monthly"
    });
    setEditingTxnId(null);
  }

  function saveTransaction() {
    const amount = Number(txForm.amount);
    if (!txForm.note.trim() || Number.isNaN(amount) || amount <= 0 || !txForm.accountId) return;
    if (txForm.type === "transfer" && !txForm.transferToAccountId) return;

    const payload: Transaction = {
      id: editingTxnId ?? crypto.randomUUID(),
      amount: Math.abs(amount),
      type: txForm.type,
      category: txForm.type === "transfer" ? "" : txForm.category.trim(),
      accountId: txForm.accountId,
      transferToAccountId: txForm.type === "transfer" ? txForm.transferToAccountId : null,
      date: txForm.date,
      note: txForm.note.trim(),
      isRecurring: txForm.isRecurring,
      recurrenceRule: txForm.isRecurring ? txForm.recurrenceRule : null
    };

    if (editingTxnId) {
      setTransactions(transactions.map((t) => (t.id === editingTxnId ? payload : t)));
    } else {
      setTransactions([...transactions, payload]);
    }
    resetTxForm();
  }

  function startEditTransaction(txn: Transaction) {
    setEditingTxnId(txn.id);
    setTxForm({
      date: txn.date,
      note: txn.note,
      amount: String(txn.amount),
      type: txn.type,
      category: txn.category ?? "",
      accountId: txn.accountId,
      transferToAccountId: txn.transferToAccountId ?? activeAccounts[1]?.id ?? "",
      isRecurring: txn.isRecurring,
      recurrenceRule: txn.recurrenceRule ?? "monthly"
    });
  }

  function deleteTransaction(id: string) {
    if (!confirm("¿Eliminar este movimiento?")) return;
    setTransactions(transactions.filter((t) => t.id !== id));
    if (editingTxnId === id) resetTxForm();
  }

  function updateCategoryBudget(categoryId: string, budget: number) {
    setCategories(
      categories.map((c) => (c.id === categoryId ? { ...c, monthlyBudget: budget } : c))
    );
  }

  return (
    <div className="page-grid">
      <section className="panel">
        <div className="section-heading">
          <h3>Saldo real hoy: {formatCurrency(patrimony)}</h3>
          <span className="muted">
            Proyectado {formatCurrency(projected)}
            {future.count
              ? ` · ${future.count} futuros (${future.net >= 0 ? "+" : ""}${formatCurrency(future.net)})`
              : ""}
          </span>
        </div>
        <p className="muted tiny">
          Solo cuentan movimientos con fecha ≤ {today}. Los gastos/ingresos futuros se aplican el día
          correspondiente.
        </p>
        <div className="account-cards">
          {activeAccounts.map((account) => {
            const balance = accountBalance(account.id, account, transactions, today);
            const projectedBalance = accountBalanceProjected(account.id, account, transactions);
            const delta = projectedBalance - balance;
            const isEditing = editingAccountId === account.id;
            return (
              <article
                key={account.id}
                className={`account-card ${isEditing ? "editing" : ""}`}
                style={{ borderColor: account.color }}
              >
                <strong>{account.name}</strong>
                <span className="muted">{accountTypeLabel(account.type)}</span>
                <strong className="account-balance">{formatCurrency(balance)}</strong>
                <span className="muted tiny">
                  Real hoy
                  {delta !== 0
                    ? ` · proyectado ${formatCurrency(projectedBalance)} (${delta >= 0 ? "+" : ""}${formatCurrency(delta)})`
                    : ""}
                </span>
                <ActionButtons
                  onEdit={() => startEditAccount(account)}
                  onDelete={() => deleteAccount(account.id)}
                />
              </article>
            );
          })}
          <article className="account-card account-card-new">
            <strong>{editingAccountId ? "Editar cuenta" : "+ Nueva cuenta"}</strong>
            {editingAccountId && (
              <p className="edit-banner">Modifica los datos y pulsa Guardar.</p>
            )}
            <div className="form-grid compact">
              <input
                value={accountForm.name}
                placeholder="Nombre"
                onChange={(e) => setAccountForm((p) => ({ ...p, name: e.target.value }))}
              />
              <select
                value={accountForm.type}
                onChange={(e) => setAccountForm((p) => ({ ...p, type: e.target.value as Account["type"] }))}
              >
                <option value="checking">Corriente</option>
                <option value="savings">Ahorro</option>
                <option value="cash">Efectivo</option>
                <option value="investment">Inversión</option>
              </select>
              <input
                type="number"
                value={accountForm.initialBalance}
                placeholder="Saldo inicial"
                onChange={(e) => setAccountForm((p) => ({ ...p, initialBalance: e.target.value }))}
              />
              <input
                type="color"
                value={accountForm.color}
                onChange={(e) => setAccountForm((p) => ({ ...p, color: e.target.value }))}
              />
              <div className="form-actions">
                <button className="primary-button" onClick={saveAccount}>
                  {editingAccountId ? "Guardar cambios" : "Crear cuenta"}
                </button>
                {editingAccountId && (
                  <button className="ghost-button" onClick={resetAccountForm}>
                    Cancelar
                  </button>
                )}
              </div>
            </div>
          </article>
        </div>
      </section>

      {upcoming.length > 0 && (
        <section className="panel">
          <div className="section-heading">
            <h3>Pendientes a futuro</h3>
            <span className="muted">Aún no afectan al saldo de hoy</span>
          </div>
          <div className="stack-list">
            {upcoming.map((txn) => {
              const account = accounts.find((a) => a.id === txn.accountId);
              const sign = txn.type === "income" ? "+" : txn.type === "expense" ? "-" : "⇄";
              return (
                <article key={txn.id} className="list-item">
                  <div>
                    <strong>{txn.note}</strong>
                    <div className="muted">
                      {formatDate(txn.date)} · {account?.name}
                      {txn.category ? ` · ${txn.category}` : ""}
                    </div>
                  </div>
                  <div>
                    <span className="tag tag-amber">Futuro</span>
                    <strong className={txn.type === "income" ? "income-text" : txn.type === "expense" ? "expense-text" : ""}>
                      {sign}
                      {formatCurrency(txn.amount)}
                    </strong>
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      )}

      <section className="panel">
        <div className="section-heading">
          <h3>Cashflow mensual</h3>
          <select value={accountFilter} onChange={(e) => setAccountFilter(e.target.value)}>
            <option value="">Todas las cuentas</option>
            {activeAccounts.map((a) => (
              <option key={a.id} value={a.id}>
                {a.name}
              </option>
            ))}
          </select>
        </div>
        <div className="chart-wrap">
          <ResponsiveContainer width="100%" height={240}>
            <BarChart data={cashflowMonthly}>
              <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
              <XAxis dataKey="month" stroke="#cbd5e1" />
              <YAxis stroke="#cbd5e1" />
              <Tooltip formatter={(v: number) => formatCurrency(v)} />
              <Bar dataKey="income" name="Ingresos" fill="#22c55e" />
              <Bar dataKey="expenses" name="Gastos" fill="#ef4444" />
            </BarChart>
          </ResponsiveContainer>
        </div>
        <div className="chart-wrap chart-small section-spaced">
          <p className="muted">Cashflow semanal ({ym})</p>
          <ResponsiveContainer width="100%" height={180}>
            <BarChart data={cashflowWeekly}>
              <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
              <XAxis dataKey="week" stroke="#cbd5e1" />
              <YAxis stroke="#cbd5e1" />
              <Tooltip formatter={(v: number) => formatCurrency(v)} />
              <Bar dataKey="income" name="Ingresos" fill="#22c55e" />
              <Bar dataKey="expenses" name="Gastos" fill="#ef4444" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </section>

      <section className="panel">
        <div className="section-heading">
          <h3>Presupuesto por categoría</h3>
        </div>
        <div className="stack-list">
          {categories
            .filter((c) => c.type === "expense" && c.monthlyBudget)
            .map((cat) => {
              const spent = categorySpent(cat.name, transactions, ym);
              const budget = cat.monthlyBudget ?? 0;
              const pct = budget ? Math.min(100, (spent / budget) * 100) : 0;
              return (
                <article key={cat.id} className="budget-row">
                  <div>
                    <strong>{cat.name}</strong>
                    <span className="muted">
                      {formatCurrency(spent)} / {formatCurrency(budget)}
                    </span>
                  </div>
                  <div className="progress-bar">
                    <div
                      className={`progress-fill ${pct > 90 ? "expense" : "income"}`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <input
                    type="number"
                    className="budget-input"
                    value={cat.monthlyBudget ?? 0}
                    onChange={(e) => updateCategoryBudget(cat.id, Number(e.target.value))}
                  />
                </article>
              );
            })}
        </div>
      </section>

      <section className="panel">
        <div className="section-heading">
          <h3>{editingTxnId ? "Editar movimiento" : "Registrar movimiento"}</h3>
        </div>
        {editingTxnId && <p className="edit-banner">Editando movimiento — guarda o cancela.</p>}
        <div className="form-grid">
          <select value={txForm.type} onChange={(e) => setTxForm((p) => ({ ...p, type: e.target.value as Transaction["type"] }))}>
            <option value="expense">Gasto</option>
            <option value="income">Ingreso</option>
            <option value="transfer">Transferencia</option>
          </select>
          <input type="date" value={txForm.date} onChange={(e) => setTxForm((p) => ({ ...p, date: e.target.value }))} />
          <input value={txForm.note} placeholder="Descripción" onChange={(e) => setTxForm((p) => ({ ...p, note: e.target.value }))} />
          <input type="number" value={txForm.amount} placeholder="Importe" onChange={(e) => setTxForm((p) => ({ ...p, amount: e.target.value }))} />
          {txForm.type !== "transfer" && (
            <>
              <input
                list="category-suggestions"
                value={txForm.category}
                placeholder="Categoría (texto libre)"
                onChange={(e) => setTxForm((p) => ({ ...p, category: e.target.value }))}
              />
              <datalist id="category-suggestions">
                {categorySuggestions.map((name) => (
                  <option key={name} value={name} />
                ))}
              </datalist>
            </>
          )}
          <select value={txForm.accountId} onChange={(e) => setTxForm((p) => ({ ...p, accountId: e.target.value }))}>
            {activeAccounts.map((a) => (
              <option key={a.id} value={a.id}>
                {a.name}
              </option>
            ))}
          </select>
          {txForm.type === "transfer" && (
            <select
              value={txForm.transferToAccountId}
              onChange={(e) => setTxForm((p) => ({ ...p, transferToAccountId: e.target.value }))}
            >
              {activeAccounts
                .filter((a) => a.id !== txForm.accountId)
                .map((a) => (
                  <option key={a.id} value={a.id}>
                    → {a.name}
                  </option>
                ))}
            </select>
          )}
          <label className="checkbox-label">
            <input
              type="checkbox"
              checked={txForm.isRecurring}
              onChange={(e) => setTxForm((p) => ({ ...p, isRecurring: e.target.checked }))}
            />
            Recurrente
          </label>
          {txForm.isRecurring && (
            <select
              value={txForm.recurrenceRule}
              onChange={(e) => setTxForm((p) => ({ ...p, recurrenceRule: e.target.value }))}
            >
              <option value="monthly">Mensual</option>
              <option value="weekly">Semanal</option>
              <option value="yearly">Anual</option>
            </select>
          )}
          <div className="form-actions">
            <button className="primary-button" onClick={saveTransaction}>
              {editingTxnId ? "Guardar cambios" : "Guardar"}
            </button>
            {editingTxnId && (
              <button className="ghost-button" onClick={resetTxForm}>
                Cancelar
              </button>
            )}
          </div>
        </div>
      </section>

      <section className="panel">
        <div className="section-heading">
          <h3>Movimientos recientes</h3>
        </div>
        <div className="stack-list">
          {[...filteredTx]
            .sort((a, b) => b.date.localeCompare(a.date))
            .slice(0, 15)
            .map((txn) => {
              const account = accounts.find((a) => a.id === txn.accountId);
              const sign = txn.type === "income" ? "+" : txn.type === "expense" ? "-" : "⇄";
              const futureTxn = isFutureDate(txn.date, today);
              return (
                <article key={txn.id} className={`list-item stack-event ${editingTxnId === txn.id ? "editing" : ""}`}>
                  <div className="list-item-actions">
                    <div>
                      <strong>{txn.note}</strong>
                      <div className="muted">
                        {txn.date} · {account?.name}
                        {txn.category ? ` · ${txn.category}` : ""}
                        {txn.isRecurring ? " · Recurrente" : ""}
                        {futureTxn ? " · No cuenta aún en saldo real" : ""}
                      </div>
                    </div>
                    <div>
                      {futureTxn && <span className="tag tag-amber">Futuro</span>}
                      <strong className={txn.type === "income" ? "income-text" : txn.type === "expense" ? "expense-text" : ""}>
                        {sign}
                        {formatCurrency(txn.amount)}
                      </strong>
                      <ActionButtons
                        onEdit={() => startEditTransaction(txn)}
                        onDelete={() => deleteTransaction(txn.id)}
                      />
                    </div>
                  </div>
                </article>
              );
            })}
        </div>
      </section>
    </div>
  );
}
