import { CheckCircle2, TicketCheck } from "lucide-react";
import Button from "../../components/Button.jsx";
import { formatDate } from "../../utils/format.js";
import "./PublicPages.css";

export default function RegistrationConfirmationPage() {
  const confirmation = (() => {
    try { return JSON.parse(sessionStorage.getItem("eventflow:last-registration") || "null"); }
    catch { return null; }
  })();
  if (!confirmation) return <main className="confirmation-page"><section className="confirmation-card card"><CheckCircle2 size={44} /><h1>Registration confirmed</h1><p>Your confirmation is saved. Return to the event page to view event details.</p><Button to="/events">Go to events</Button></section></main>;
  return (
    <main className="confirmation-page">
      <section className="confirmation-card card">
        <span className="confirmation-card__icon"><CheckCircle2 size={28} /></span>
        <span className="eyebrow">You're all set</span>
        <h1>Registration confirmed</h1>
        <p>A confirmation email may take a moment to arrive. Your registration details are below.</p>
        <div className="confirmation-details">
          <div><span>Registration ID</span><strong className="confirmation-id">{confirmation.id}</strong></div>
          <div><span>Participant</span><strong>{confirmation.participant?.name}</strong></div>
          <div><span>Event</span><strong>{confirmation.event_name}</strong></div>
          <div><span>Ticket category</span><strong><TicketCheck size={16} />{confirmation.ticket_category_name}</strong></div>
          {confirmation.event_date && <div><span>Event date</span><strong>{formatDate(confirmation.event_date)}</strong></div>}
        </div>
        <Button to={`/event/${confirmation.event_slug}`}>Back to event</Button>
      </section>
    </main>
  );
}
