import "./StatCard.css";

export default function StatCard({ label, value, detail, icon: Icon }) {
  return (
    <article className="stat-card card">
      <div className="stat-card__top">
        <span>{label}</span>
        {Icon && <span className="stat-card__icon"><Icon size={18} aria-hidden="true" /></span>}
      </div>
      <strong>{value ?? "—"}</strong>
      {detail && <small>{detail}</small>}
    </article>
  );
}
