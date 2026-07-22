import { useMemo, useState } from "react";
import ActionButtons from "../components/ActionButtons";
import type { CalendarEvent, Task } from "../types";
import { formatDateTime } from "../utils";

type ViewMode = "day" | "week" | "month";

interface CalendarPageProps {
  events: CalendarEvent[];
  tasks: Task[];
  setEvents: (events: CalendarEvent[]) => void;
  setTasks: (tasks: Task[]) => void;
}

type EventForm = {
  title: string;
  date: string;
  startTime: string;
  endTime: string;
  allDay: boolean;
  tag: string;
  notes: string;
};

const TAGS = ["Trabajo", "Personal", "Salud", "Otros"];

const emptyForm = (date: string): EventForm => ({
  title: "",
  date,
  startTime: "09:00",
  endTime: "10:00",
  allDay: false,
  tag: "Personal",
  notes: ""
});

export default function CalendarPage({ events, tasks, setEvents, setTasks }: CalendarPageProps) {
  const today = new Date();
  const [viewMode, setViewMode] = useState<ViewMode>("month");
  const [selectedDate, setSelectedDate] = useState(today.toISOString().slice(0, 10));
  const [tagFilter, setTagFilter] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<EventForm>(emptyForm(today.toISOString().slice(0, 10)));

  const filteredEvents = useMemo(
    () => events.filter((e) => !tagFilter || e.tag === tagFilter),
    [events, tagFilter]
  );

  const selectedEvents = useMemo(
    () =>
      filteredEvents
        .filter((e) => e.startAt.slice(0, 10) === selectedDate)
        .sort((a, b) => a.startAt.localeCompare(b.startAt)),
    [filteredEvents, selectedDate]
  );

  const weekDays = useMemo(() => {
    const start = new Date(selectedDate);
    const day = start.getDay();
    const monday = new Date(start);
    monday.setDate(start.getDate() - ((day + 6) % 7));
    return Array.from({ length: 7 }, (_, i) => {
      const d = new Date(monday);
      d.setDate(monday.getDate() + i);
      return d.toISOString().slice(0, 10);
    });
  }, [selectedDate]);

  const monthDays = useMemo(() => {
    const d = new Date(selectedDate);
    const monthStart = new Date(d.getFullYear(), d.getMonth(), 1);
    const monthEnd = new Date(d.getFullYear(), d.getMonth() + 1, 0);
    return Array.from({ length: monthEnd.getDate() }, (_, i) => {
      const date = new Date(monthStart.getFullYear(), monthStart.getMonth(), i + 1);
      return date.toISOString().slice(0, 10);
    });
  }, [selectedDate]);

  function resetForm() {
    setForm(emptyForm(selectedDate));
    setEditingId(null);
  }

  function saveEvent() {
    if (!form.title.trim()) return;
    const startAt = form.allDay ? `${form.date}T00:00:00` : `${form.date}T${form.startTime}:00`;
    const endAt = form.allDay ? `${form.date}T23:59:59` : `${form.date}T${form.endTime}:00`;

    if (editingId) {
      setEvents(
        events.map((e) =>
          e.id === editingId
            ? { ...e, title: form.title, startAt, endAt, allDay: form.allDay, notes: form.notes, tag: form.tag }
            : e
        )
      );
    } else {
      setEvents([
        ...events,
        {
          id: crypto.randomUUID(),
          title: form.title,
          startAt,
          endAt,
          allDay: form.allDay,
          notes: form.notes,
          tag: form.tag,
          linkedTaskId: null
        }
      ]);
    }
    resetForm();
  }

  function startEdit(event: CalendarEvent) {
    setEditingId(event.id);
    setSelectedDate(event.startAt.slice(0, 10));
    setForm({
      title: event.title,
      date: event.startAt.slice(0, 10),
      startTime: event.allDay ? "09:00" : event.startAt.slice(11, 16),
      endTime: event.allDay ? "10:00" : event.endAt.slice(11, 16),
      allDay: event.allDay,
      tag: event.tag,
      notes: event.notes
    });
  }

  function deleteEvent(id: string) {
    if (!confirm("¿Eliminar este evento?")) return;
    setEvents(events.filter((e) => e.id !== id));
    setTasks(tasks.map((t) => (t.linkedEventId === id ? { ...t, linkedEventId: null } : t)));
    if (editingId === id) resetForm();
  }

  function linkToTask(eventId: string, taskId: string) {
    setEvents(events.map((e) => (e.id === eventId ? { ...e, linkedTaskId: taskId || null } : e)));
    setTasks(tasks.map((t) => (t.id === taskId ? { ...t, linkedEventId: eventId } : t)));
  }

  const monthLabel = new Date(selectedDate).toLocaleDateString("es-ES", { month: "long", year: "numeric" });

  function EventRow({ event }: { event: CalendarEvent }) {
    return (
      <article key={event.id} className={`list-item stack-event ${editingId === event.id ? "editing" : ""}`}>
        <div className="list-item-actions">
          <div>
            <strong>{event.title}</strong>
            <div className="muted">{formatDateTime(event.startAt, event.allDay)}</div>
            {event.notes && <p className="muted tiny">{event.notes}</p>}
          </div>
          <div>
            <span className="tag tag-amber">{event.tag}</span>
            <select
              value={event.linkedTaskId ?? ""}
              onChange={(e) => linkToTask(event.id, e.target.value)}
              className="small-select"
            >
              <option value="">Vincular tarea...</option>
              {tasks.filter((t) => !t.archived).map((t) => (
                <option key={t.id} value={t.id}>
                  {t.title}
                </option>
              ))}
            </select>
            <ActionButtons onEdit={() => startEdit(event)} onDelete={() => deleteEvent(event.id)} />
          </div>
        </div>
      </article>
    );
  }

  return (
    <div className="page-grid">
      <section className="panel">
        <div className="section-heading">
          <h3>Agenda</h3>
          <div className="view-tabs">
            {(["day", "week", "month"] as ViewMode[]).map((mode) => (
              <button
                key={mode}
                className={viewMode === mode ? "tab active" : "tab"}
                onClick={() => setViewMode(mode)}
              >
                {mode === "day" ? "Día" : mode === "week" ? "Semana" : "Mes"}
              </button>
            ))}
          </div>
        </div>
        <div className="filter-row">
          <select value={tagFilter} onChange={(e) => setTagFilter(e.target.value)}>
            <option value="">Todas las etiquetas</option>
            {TAGS.map((tag) => (
              <option key={tag} value={tag}>
                {tag}
              </option>
            ))}
          </select>
          <input type="month" value={selectedDate.slice(0, 7)} onChange={(e) => setSelectedDate(`${e.target.value}-01`)} />
        </div>

        {viewMode === "month" && (
          <>
            <h4 className="month-title">{monthLabel}</h4>
            <div className="calendar-grid">
              {monthDays.map((date) => {
                const count = filteredEvents.filter((e) => e.startAt.slice(0, 10) === date).length;
                const isToday = date === today.toISOString().slice(0, 10);
                return (
                  <button
                    key={date}
                    className={`calendar-day ${date === selectedDate ? "selected" : ""} ${isToday ? "today" : ""}`}
                    onClick={() => {
                      setSelectedDate(date);
                      if (!editingId) setForm((p) => ({ ...p, date }));
                    }}
                  >
                    <strong>{Number(date.slice(8, 10))}</strong>
                    <span className="muted">{count} eventos</span>
                  </button>
                );
              })}
            </div>
          </>
        )}

        {viewMode === "week" && (
          <div className="week-grid">
            {weekDays.map((date) => {
              const dayEvents = filteredEvents.filter((e) => e.startAt.slice(0, 10) === date);
              return (
                <div key={date} className={`week-day ${date === selectedDate ? "selected" : ""}`}>
                  <button className="week-day-header" onClick={() => setSelectedDate(date)}>
                    <strong>{formatDateTime(`${date}T12:00:00`, true).split("·")[0]}</strong>
                  </button>
                  {dayEvents.map((ev) => (
                    <div key={ev.id} className="week-event">
                      <span>{ev.title}</span>
                      <span className="muted tiny">{formatDateTime(ev.startAt, ev.allDay)}</span>
                      <ActionButtons onEdit={() => startEdit(ev)} onDelete={() => deleteEvent(ev.id)} />
                    </div>
                  ))}
                </div>
              );
            })}
          </div>
        )}

        {viewMode === "day" && (
          <div className="day-view">
            <input type="date" value={selectedDate} onChange={(e) => setSelectedDate(e.target.value)} />
            <div className="stack-list section-spaced">
              {selectedEvents.map((event) => (
                <EventRow key={event.id} event={event} />
              ))}
              {selectedEvents.length === 0 && <p className="muted">Sin eventos este día.</p>}
            </div>
          </div>
        )}
      </section>

      <section className="panel">
        <div className="section-heading">
          <h3>Eventos del {selectedDate}</h3>
        </div>
        <div className="stack-list">
          {selectedEvents.map((event) => (
            <EventRow key={event.id} event={event} />
          ))}
          {selectedEvents.length === 0 && <p className="muted">Sin eventos este día.</p>}
        </div>

        <div className="section-heading section-spaced">
          <h3>{editingId ? "Editar evento" : "Nuevo evento"}</h3>
        </div>
        {editingId && <p className="edit-banner">Editando evento — guarda o cancela.</p>}
        <div className="form-grid">
          <input value={form.title} placeholder="Título" onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))} />
          <input type="date" value={form.date} onChange={(e) => setForm((p) => ({ ...p, date: e.target.value }))} />
          <label className="checkbox-label">
            <input type="checkbox" checked={form.allDay} onChange={(e) => setForm((p) => ({ ...p, allDay: e.target.checked }))} />
            Todo el día
          </label>
          {!form.allDay && (
            <>
              <input type="time" value={form.startTime} onChange={(e) => setForm((p) => ({ ...p, startTime: e.target.value }))} />
              <input type="time" value={form.endTime} onChange={(e) => setForm((p) => ({ ...p, endTime: e.target.value }))} />
            </>
          )}
          <select value={form.tag} onChange={(e) => setForm((p) => ({ ...p, tag: e.target.value }))}>
            {TAGS.map((tag) => (
              <option key={tag} value={tag}>
                {tag}
              </option>
            ))}
          </select>
          <input value={form.notes} placeholder="Notas" onChange={(e) => setForm((p) => ({ ...p, notes: e.target.value }))} />
          <div className="form-actions">
            <button className="primary-button" onClick={saveEvent}>
              {editingId ? "Guardar cambios" : "Crear evento"}
            </button>
            {editingId && (
              <button className="ghost-button" onClick={resetForm}>
                Cancelar
              </button>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
