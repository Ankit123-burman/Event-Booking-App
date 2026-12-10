import { useState } from "react";
import { ArrowLeft, CalendarDays, Copy, ExternalLink, Globe2, MapPin, Pencil, Users } from "lucide-react";
import { Link, useParams } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import api, { getErrorMessage } from "../../api/client.js";
import Button from "../../components/Button.jsx";
import PageHeader from "../../components/PageHeader.jsx";
import StatCard from "../../components/StatCard.jsx";
import StatusBadge from "../../components/StatusBadge.jsx";
import { ErrorState, LoadingState } from "../../components/AsyncState.jsx";
import { formatDate, formatTime } from "../../utils/format.js";
import TicketCategoriesPanel from "./TicketCategoriesPanel.jsx";
import LandingBuilderPanel from "./LandingBuilderPanel.jsx";
import RegistrationFormBuilderPanel from "./RegistrationFormBuilderPanel.jsx";
import ParticipantsPanel from "./ParticipantsPanel.jsx";
import "./EventManagementPage.css";

const tabs = [
  ["overview", "Overview"],
  ["tickets", "Ticket categories"],
  ["landing", "Landing page"],
  ["form", "Registration form"],
  ["participants", "Participants"],
];

export default function EventManagementPage() {
  const { eventId } = useParams();
  const [activeTab, setActiveTab] = useState("overview");
  const queryClient = useQueryClient();
  const eventQuery = useQuery({ queryKey: ["event", eventId], queryFn: async () => (await api.get(`/events/${eventId}`)).data.data });
  const dashboardQuery = useQuery({ queryKey: ["event-dashboard", eventId], queryFn: async () => (await api.get(`/events/${eventId}/dashboard`)).data.data });
  const statusMutation = useMutation({
    mutationFn: (status) => api.patch(`/events/${eventId}/publish`, { status }),
    onSuccess: (_data, status) => {
      toast.success(status === "published" ? "Event published." : "Event moved to draft.");
      queryClient.invalidateQueries({ queryKey: ["event", eventId] });
      queryClient.invalidateQueries({ queryKey: ["events"] });
    },
    onError: (error) => toast.error(getErrorMessage(error, "Couldn't update event status.")),
  });
  const closeMutation = useMutation({
    mutationFn: () => api.patch(`/events/${eventId}/close-registration`),
    onSuccess: () => { toast.success("Registration closed."); queryClient.invalidateQueries({ queryKey: ["event", eventId] }); },
    onError: (error) => toast.error(getErrorMessage(error, "Couldn't close registration.")),
  });

  if (eventQuery.isPending) return <LoadingState label="Loading event workspace..." />;
  if (eventQuery.isError) return <ErrorState message="This event could not be loaded." onRetry={() => eventQuery.refetch()} />;
  const event = eventQuery.data;
  const dashboard = dashboardQuery.data;
  const publicUrl = event.slug ? `${window.location.origin}/event/${event.slug}` : null;

  const copyUrl = async () => {
    if (!publicUrl) return;
    try { await navigator.clipboard.writeText(publicUrl); toast.success("Public URL copied."); }
    catch { toast.error("Clipboard access is unavailable in this browser."); }
  };

  return (
    <div className="page-stack">
      <PageHeader
        title={event.name}
        description={`${event.category || "Event"} · ${formatDate(event.event_date)}`}
        back={<Link to="/events" className="event-form__back" aria-label="Back to events"><ArrowLeft size={18} /></Link>}
        actions={<><Button variant="secondary" to={`/events/${eventId}/edit`}><Pencil size={16} />Edit</Button><Button disabled={statusMutation.isPending} onClick={() => statusMutation.mutate(event.status === "published" ? "draft" : "published")}>{event.status === "published" ? "Unpublish" : "Publish event"}</Button></>}
      />
      <nav className="event-tabs" aria-label="Event management sections">
        {tabs.map(([id, label]) => <button key={id} className={activeTab === id ? "is-active" : ""} onClick={() => setActiveTab(id)}>{label}</button>)}
      </nav>
      {activeTab === "overview" && (
        <div className="page-stack">
          <section className="event-overview-stats">
            <StatCard label="Registrations" value={dashboard?.total_registrations ?? "—"} icon={Users} detail="Confirmed attendee sign-ups" />
            <StatCard label="Remaining seats" value={dashboard?.remaining_seats ?? "—"} icon={CalendarDays} detail={`Capacity ${event.capacity}`} />
            <StatCard label="Event status" value={<StatusBadge status={event.status} />} icon={Globe2} detail={event.registration_closed ? "Registration closed" : "Registration window set"} />
          </section>
          <section className="event-overview-grid">
            <article className="event-overview-card card">
              <div className="row-between"><h2>Event details</h2><Button size="sm" variant="secondary" to={`/events/${eventId}/edit`}><Pencil size={14} />Edit details</Button></div>
              <p>{event.description || "No description has been added."}</p>
              <div className="event-detail-list">
                <span><CalendarDays size={16} />{formatDate(event.event_date)} · {formatTime(event.start_time)} – {formatTime(event.end_time)}</span>
                <span><Globe2 size={16} />{event.event_mode === "online" ? "Online event" : "In-person event"}</span>
                {event.location && <span><MapPin size={16} />{event.location}</span>}
              </div>
              <div className="event-progress">
                <div className="row-between"><span>Capacity used</span><strong>{dashboard?.total_registrations ?? 0} / {event.capacity}</strong></div>
                <div className="progress-track"><span style={{ width: `${Math.min(100, ((dashboard?.total_registrations || 0) / Math.max(event.capacity, 1)) * 100)}%` }} /></div>
              </div>
            </article>
            <article className="event-overview-card card">
              <div className="row-between"><h2>Public event page</h2><ExternalLink size={17} className="muted" /></div>
              <p>Share this link with attendees when your event is published.</p>
              {publicUrl ? <div className="public-url"><span>{publicUrl}</span><button aria-label="Copy public event URL" onClick={copyUrl}><Copy size={16} /></button></div> : <p className="muted">A public URL will be available after the event is saved.</p>}
              {event.status !== "published" && <div className="inline-notice">Publish this event to make it visible to attendees.</div>}
              <div className="event-overview-actions"><Button variant="secondary" disabled={!publicUrl || event.status !== "published"} to={event.status === "published" ? `/event/${event.slug}` : undefined}>View public page</Button><Button variant="ghost" disabled={closeMutation.isPending || event.registration_closed} onClick={() => closeMutation.mutate()}>{event.registration_closed ? "Registration closed" : "Close registrations"}</Button></div>
            </article>
          </section>
          {dashboardQuery.isError && <p className="inline-error">Event metrics are temporarily unavailable.</p>}
          {dashboard?.registrations_per_category?.length > 0 && (
            <section className="event-overview-card card">
              <h2>Registrations by ticket category</h2>
              <div className="category-summary-list">
                {dashboard.registrations_per_category.map((category) => <div key={category.id} className="category-summary"><span>{category.name}</span><strong>{category.registrations} registered</strong><span className="muted">{category.remaining_seats} seats left</span></div>)}
              </div>
            </section>
          )}
        </div>
      )}
      {activeTab === "tickets" && <TicketCategoriesPanel eventId={eventId} eventCapacity={Number(event.capacity)} />}
      {activeTab === "landing" && <LandingBuilderPanel event={event} />}
      {activeTab === "form" && <RegistrationFormBuilderPanel eventId={eventId} />}
      {activeTab === "participants" && <ParticipantsPanel eventId={eventId} />}
    </div>
  );
}
