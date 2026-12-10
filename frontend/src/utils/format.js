export const formatDate = (value, options = { dateStyle: "medium" }) => {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.valueOf()) ? "—" : new Intl.DateTimeFormat(undefined, options).format(date);
};

export const formatTime = (value) => {
  if (!value) return "";
  const [hours, minutes] = String(value).split(":");
  const date = new Date();
  date.setHours(Number(hours), Number(minutes), 0, 0);
  return new Intl.DateTimeFormat(undefined, { hour: "numeric", minute: "2-digit" }).format(date);
};

export const remainingSeats = (capacity, registered) =>
  Math.max(Number(capacity || 0) - Number(registered || 0), 0);

export const slugify = (value) =>
  value.toLowerCase().trim().replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "");
