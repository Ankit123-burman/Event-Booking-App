import { CalendarDays, Clock3, MapPin, Users } from "lucide-react";
import { Link } from "react-router-dom";
import StatusBadge from "./StatusBadge.jsx";
import Button from "./Button.jsx";
import { formatDate, formatTime } from "../utils/format.js";
import "./EventCard.css";

export default function EventCard({ event, onDelete, onToggle }) {
  const isPublished = event.status === "published";
  return (
    <article className="event-card card">
      <div className="event-card__top">
        <div className="event-card__icon"><CalendarDays size={20} /></div>
        <StatusBadge status={event.status} />
      </div>
      <div className="event-card__body">
        <span className="eyebrow">{event.category || (event.event_mode === "online" ? "Online event" : "In-person event")}</span>
        <h2><Link to={`/events/${event.id}`}>{event.name}</Link></h2>
        <div className="event-card__meta">
          <span><CalendarDays size={15} />{formatDate(event.event_date)}</span>
          <span><Clock3 size={15} />{formatTime(event.start_time)}</span>
          {event.location && <span><MapPin size={15} />{event.location}</span>}
          <span><Users size={15} />{event.capacity ?? "—"} seats</span>
        </div>
      </div>
      <div className="event-card__actions">
        <Button size="sm" variant="secondary" to={`/events/${event.id}`}>Manage event</Button>
        <Link className="event-card__edit" to={`/events/${event.id}/edit`}>Edit</Link>
        {onToggle && <button className="event-card__edit" onClick={() => onToggle(event)}>{isPublished ? "Unpublish" : "Publish"}</button>}
        {onDelete && <button className="event-card__delete" aria-label={`Delete ${event.name}`} onClick={() => onDelete(event)}>Delete</button>}
      </div>
    </article>
  );
}
