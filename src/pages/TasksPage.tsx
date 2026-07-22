import { useMemo, useState } from "react";
import ActionButtons from "../components/ActionButtons";
import type { CalendarEvent, Task, TaskStatus } from "../types";
import { formatDate, parseTags, priorityLabel, todayIso } from "../utils";

const columns: Array<{ id: TaskStatus; title: string }> = [
  { id: "backlog", title: "Backlog" },
  { id: "in_progress", title: "En progreso" },
  { id: "done", title: "Hecho" }
];

interface TasksPageProps {
  tasks: Task[];
  events: CalendarEvent[];
  setTasks: (tasks: Task[]) => void;
  setEvents: (events: CalendarEvent[]) => void;
}

type TaskForm = {
  title: string;
  description: string;
  dueDate: string;
  priority: Task["priority"];
  tags: string;
};

const emptyForm = (): TaskForm => ({
  title: "",
  description: "",
  dueDate: "",
  priority: "medium",
  tags: ""
});

export default function TasksPage({ tasks, events, setTasks, setEvents }: TasksPageProps) {
  const [form, setForm] = useState<TaskForm>(emptyForm());
  const [editingId, setEditingId] = useState<string | null>(null);
  const [tagFilter, setTagFilter] = useState("");
  const [priorityFilter, setPriorityFilter] = useState<"" | Task["priority"]>("");
  const [showArchived, setShowArchived] = useState(false);

  const allTags = useMemo(() => {
    const tags = new Set<string>();
    for (const task of tasks) {
      parseTags(task.tags).forEach((t) => tags.add(t));
    }
    return [...tags].sort();
  }, [tasks]);

  const filteredTasks = useMemo(() => {
    return tasks.filter((task) => {
      if (!showArchived && task.archived) return false;
      if (showArchived && !task.archived) return false;
      if (tagFilter && !parseTags(task.tags).includes(tagFilter)) return false;
      if (priorityFilter && task.priority !== priorityFilter) return false;
      return true;
    });
  }, [tasks, tagFilter, priorityFilter, showArchived]);

  function resetForm() {
    setForm(emptyForm());
    setEditingId(null);
  }

  function saveTask() {
    if (!form.title.trim()) return;

    if (editingId) {
      setTasks(
        tasks.map((task) =>
          task.id === editingId
            ? {
                ...task,
                title: form.title,
                description: form.description,
                dueDate: form.dueDate || null,
                priority: form.priority,
                tags: form.tags
              }
            : task
        )
      );
    } else {
      setTasks([
        ...tasks,
        {
          id: crypto.randomUUID(),
          title: form.title,
          description: form.description,
          dueDate: form.dueDate || null,
          priority: form.priority,
          tags: form.tags,
          status: "backlog",
          linkedEventId: null,
          position: tasks.length,
          archived: false
        }
      ]);
    }
    resetForm();
  }

  function startEdit(task: Task) {
    setEditingId(task.id);
    setForm({
      title: task.title,
      description: task.description,
      dueDate: task.dueDate ?? "",
      priority: task.priority,
      tags: task.tags
    });
  }

  function deleteTask(id: string) {
    if (!confirm("¿Eliminar esta tarea?")) return;
    setTasks(tasks.filter((t) => t.id !== id));
    if (editingId === id) resetForm();
    setEvents(events.map((e) => (e.linkedTaskId === id ? { ...e, linkedTaskId: null } : e)));
  }

  function updateStatus(id: string, status: TaskStatus) {
    setTasks(tasks.map((task) => (task.id === id ? { ...task, status } : task)));
  }

  function archiveTask(id: string) {
    setTasks(tasks.map((task) => (task.id === id ? { ...task, archived: true, status: "done" } : task)));
  }

  function linkToEvent(taskId: string, eventId: string) {
    setTasks(tasks.map((t) => (t.id === taskId ? { ...t, linkedEventId: eventId || null } : t)));
    setEvents(events.map((e) => (e.id === eventId ? { ...e, linkedTaskId: taskId } : e)));
  }

  const today = todayIso();

  return (
    <div className="page-grid">
      <section className="panel">
        <div className="section-heading">
          <h3>{editingId ? "Editar tarea" : "Nueva tarea"}</h3>
          <span className="muted">Kanban con arrastrar y soltar</span>
        </div>
        {editingId && (
          <p className="edit-banner">Editando tarea — guarda los cambios o cancela.</p>
        )}
        <div className="form-grid">
          <input
            value={form.title}
            placeholder="Título"
            onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))}
          />
          <input
            value={form.description}
            placeholder="Descripción"
            onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
          />
          <input type="date" value={form.dueDate} onChange={(e) => setForm((p) => ({ ...p, dueDate: e.target.value }))} />
          <select value={form.priority} onChange={(e) => setForm((p) => ({ ...p, priority: e.target.value as Task["priority"] }))}>
            <option value="low">Prioridad baja</option>
            <option value="medium">Prioridad media</option>
            <option value="high">Prioridad alta</option>
          </select>
          <input
            value={form.tags}
            placeholder="Etiquetas (casa, trabajo...)"
            onChange={(e) => setForm((p) => ({ ...p, tags: e.target.value }))}
          />
          <div className="form-actions">
            <button className="primary-button" onClick={saveTask}>
              {editingId ? "Guardar cambios" : "Crear tarea"}
            </button>
            {editingId && (
              <button className="ghost-button" onClick={resetForm}>
                Cancelar
              </button>
            )}
          </div>
        </div>
        <div className="filter-row section-spaced">
          <select value={tagFilter} onChange={(e) => setTagFilter(e.target.value)}>
            <option value="">Todas las etiquetas</option>
            {allTags.map((tag) => (
              <option key={tag} value={tag}>
                #{tag}
              </option>
            ))}
          </select>
          <select value={priorityFilter} onChange={(e) => setPriorityFilter(e.target.value as "" | Task["priority"])}>
            <option value="">Todas las prioridades</option>
            <option value="high">Alta</option>
            <option value="medium">Media</option>
            <option value="low">Baja</option>
          </select>
          <button className="ghost-button" onClick={() => setShowArchived((v) => !v)}>
            {showArchived ? "Ver activas" : "Ver archivadas"}
          </button>
        </div>
      </section>

      <section className="kanban-grid">
        {columns.map((column) => (
          <div
            key={column.id}
            className="panel kanban-column"
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              const taskId = e.dataTransfer.getData("text/plain");
              updateStatus(taskId, column.id);
            }}
          >
            <div className="section-heading">
              <h3>{column.title}</h3>
              <span className="muted">
                {filteredTasks.filter((t) => t.status === column.id).length} tareas
              </span>
            </div>
            <div className="stack-list">
              {filteredTasks
                .filter((task) => task.status === column.id)
                .map((task) => {
                  const overdue = task.dueDate && task.dueDate < today && task.status !== "done";
                  return (
                    <article
                      key={task.id}
                      className={`task-card ${overdue ? "overdue" : ""} ${editingId === task.id ? "editing" : ""}`}
                      draggable
                      onDragStart={(e) => e.dataTransfer.setData("text/plain", task.id)}
                    >
                      <div className="list-item">
                        <strong>{task.title}</strong>
                        <span className={`tag priority-${task.priority}`}>{priorityLabel(task.priority)}</span>
                      </div>
                      <p className="muted">{task.description || "Sin descripción"}</p>
                      {parseTags(task.tags).length > 0 && (
                        <div className="tag-row">
                          {parseTags(task.tags).map((tag) => (
                            <span key={tag} className="tag small">
                              #{tag}
                            </span>
                          ))}
                        </div>
                      )}
                      <div className="list-item">
                        <span className={overdue ? "overdue-text" : "muted"}>
                          {task.dueDate ? formatDate(task.dueDate) : "Sin fecha"}
                          {overdue ? " · Vencida" : ""}
                        </span>
                      </div>
                      <select
                        value={task.linkedEventId ?? ""}
                        onChange={(e) => linkToEvent(task.id, e.target.value)}
                        className="small-select"
                      >
                        <option value="">Vincular evento...</option>
                        {events.map((ev) => (
                          <option key={ev.id} value={ev.id}>
                            {ev.title}
                          </option>
                        ))}
                      </select>
                      <ActionButtons onEdit={() => startEdit(task)} onDelete={() => deleteTask(task.id)} />
                      {column.id === "done" && !task.archived && (
                        <button className="ghost-button small" onClick={() => archiveTask(task.id)}>
                          Archivar
                        </button>
                      )}
                    </article>
                  );
                })}
            </div>
          </div>
        ))}
      </section>
    </div>
  );
}
