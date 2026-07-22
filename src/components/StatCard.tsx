interface StatCardProps {
  label: string;
  value: string;
  hint?: string;
  alert?: boolean;
}

export default function StatCard({ label, value, hint, alert }: StatCardProps) {
  return (
    <section className={`stat-card ${alert ? "stat-card-alert" : ""}`}>
      <span className="stat-label">{label}</span>
      <strong>{value}</strong>
      {hint ? <small className="muted">{hint}</small> : null}
    </section>
  );
}
