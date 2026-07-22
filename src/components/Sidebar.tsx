import type { View } from "../types";

const items: Array<{ id: View; label: string; icon: string }> = [
  { id: "home", label: "Inicio", icon: "⌂" },
  { id: "calendar", label: "Agenda", icon: "◷" },
  { id: "tasks", label: "Tareas", icon: "☰" },
  { id: "finance", label: "Finanzas", icon: "€" },
  { id: "settings", label: "Ajustes", icon: "⚙" }
];

interface SidebarProps {
  activeView: View;
  onSelect: (view: View) => void;
}

export default function Sidebar({ activeView, onSelect }: SidebarProps) {
  return (
    <aside className="sidebar">
      <div>
        <div className="brand">LD</div>
        <h2>Life Dashboard</h2>
        <p className="muted">Gestión personal local</p>
      </div>
      <nav className="nav-list">
        {items.map((item) => (
          <button
            key={item.id}
            className={item.id === activeView ? "nav-item active" : "nav-item"}
            onClick={() => onSelect(item.id)}
          >
            <span className="nav-icon">{item.icon}</span>
            {item.label}
          </button>
        ))}
      </nav>
      <p className="sidebar-footer muted">Datos en disco I:</p>
    </aside>
  );
}
