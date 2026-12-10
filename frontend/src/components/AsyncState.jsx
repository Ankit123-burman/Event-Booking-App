import { AlertCircle, LoaderCircle, SearchX } from "lucide-react";
import Button from "./Button.jsx";
import "./AsyncState.css";

export function LoadingState({ label = "Loading..." }) {
  return <div className="async-state" role="status"><LoaderCircle className="loading-spin" size={22} />{label}</div>;
}

export function ErrorState({ message = "We couldn't load this information.", onRetry }) {
  return (
    <div className="async-state async-state--error" role="alert">
      <AlertCircle size={22} />
      <span>{message}</span>
      {onRetry && <Button variant="secondary" size="sm" onClick={onRetry}>Try again</Button>}
    </div>
  );
}

export function EmptyState({ title = "Nothing here yet", description, action }) {
  return (
    <div className="empty-state card">
      <span className="empty-state__icon"><SearchX size={22} /></span>
      <h2>{title}</h2>
      {description && <p>{description}</p>}
      {action}
    </div>
  );
}
