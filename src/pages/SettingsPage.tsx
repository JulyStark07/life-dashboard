import { getLifeDashboardApi } from "../api";
import type { DashboardState } from "../types";

interface SettingsPageProps {
  state: DashboardState;
  onImport: (state: DashboardState) => void;
}

export default function SettingsPage({ state, onImport }: SettingsPageProps) {
  async function handleExport() {
    await getLifeDashboardApi().exportJson();
  }

  async function handleImport() {
    const result = await getLifeDashboardApi().importJson();
    if (!result.cancelled) {
      onImport({ ...result.data, dbPath: result.dbPath });
    }
  }

  return (
    <div className="page-grid two-column">
      <section className="panel">
        <div className="section-heading">
          <h3>Preferencias</h3>
        </div>
        <div className="settings-list">
          <article className="list-item">
            <div>
              <strong>Tema</strong>
              <div className="muted">Modo oscuro</div>
            </div>
            <span className="tag">Oscuro</span>
          </article>
          <article className="list-item">
            <div>
              <strong>Moneda</strong>
              <div className="muted">Formato europeo</div>
            </div>
            <span className="tag">{state.settings.currency}</span>
          </article>
          <article className="list-item">
            <div>
              <strong>Idioma</strong>
              <div className="muted">Interfaz en español</div>
            </div>
            <span className="tag">Español</span>
          </article>
          <article className="list-item">
            <div>
              <strong>Ubicación de datos</strong>
              <div className="muted">{state.dbPath}</div>
            </div>
            <span className="tag">SQLite</span>
          </article>
          <article className="list-item">
            <div>
              <strong>Almacenamiento</strong>
              <div className="muted">Disco I: — local, sin nube</div>
            </div>
            <span className="tag">Local-first</span>
          </article>
        </div>
      </section>

      <section className="panel">
        <div className="section-heading">
          <h3>Copia de seguridad</h3>
          <span className="muted">Exportar o importar todos los datos</span>
        </div>
        <div className="action-row">
          <button className="primary-button" onClick={handleExport}>
            Exportar JSON
          </button>
          <button className="ghost-button" onClick={handleImport}>
            Importar JSON
          </button>
        </div>
        <p className="muted section-spaced">
          La exportación incluye tareas, eventos, cuentas, categorías, transacciones y ajustes. La
          importación reemplaza todos los datos locales actuales.
        </p>
        <div className="stats-grid section-spaced">
          <div className="stat-card">
            <span className="stat-label">Tareas</span>
            <strong>{state.tasks.length}</strong>
          </div>
          <div className="stat-card">
            <span className="stat-label">Eventos</span>
            <strong>{state.calendarEvents.length}</strong>
          </div>
          <div className="stat-card">
            <span className="stat-label">Cuentas</span>
            <strong>{state.accounts.length}</strong>
          </div>
          <div className="stat-card">
            <span className="stat-label">Movimientos</span>
            <strong>{state.transactions.length}</strong>
          </div>
        </div>
      </section>
    </div>
  );
}
