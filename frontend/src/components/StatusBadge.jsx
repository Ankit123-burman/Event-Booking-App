import "./StatusBadge.css";

export default function StatusBadge({ status }) {
  const value = String(status || "unknown").toLowerCase();
  const kind = value === "published" || value === "registered" || value === "confirmed"
    ? "success"
    : value === "draft" || value === "upcoming"
      ? "neutral"
      : value === "closed" || value === "past"
        ? "warning"
        : "muted";
  return <span className={`status-badge status-badge--${kind}`}>{value.replaceAll("_", " ")}</span>;
}
