import { useMemo } from "react";
import { Link } from "react-router-dom";
import { CalendarDays, CalendarRange, Clock3, Plus, Users } from "lucide-react";
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { useQuery } from "@tanstack/react-query";
import api from "../../api/client.js";
import PageHeader from "../../components/PageHeader.jsx";
import Button from "../../components/Button.jsx";
import StatCard from "../../components/StatCard.jsx";
import EventCard from "../../components/EventCard.jsx";
import DataTable from "../../components/DataTable.jsx";
import StatusBadge from "../../components/StatusBadge.jsx";
import { EmptyState, ErrorState, LoadingState } from "../../components/AsyncState.jsx";
import { formatDate } from "../../utils/format.js";
import "./DashboardPage.css";

const fetchDashboard = async () => (await api.get("/dashboard/organization")).data.data;
const fetchEvents = async () => (await api.get("/events")).data.data;

export default function DashboardPage() {
  const dashboard = useQuery({ queryKey: ["dashboard", "organization"], queryFn: fetchDashboard });
  const eventsQuery = useQuery({ queryKey: ["events"], queryFn: fetchEvents });
  const data = dashboard.data;
  const events = eventsQuery.data || [];
  const today = new Date().toISOString().slice(0, 10);
  const upcoming = events.filter((event) => String(event.event_date).slice(0, 10) >= today).slice(0, 3);
  const past = events.filter((event) => String(event.event_date).slice(0, 10) < today).slice(0, 3);
  const chartData = useMemo(() => {
    const days = new Map();
    for (let offset = 6; offset >= 0; offset -= 1) {
      const date = new Date();
      date.setDate(date.getDate() - offset);
      const key = date.toISOString().slice(0, 10);
      days.set(key, { day: new Intl.DateTimeFormat(undefined, { weekday: "short" }).format(date), registrations: 0 });
    }
    for (const item of data?.recent_registrations || []) {
      const key = String(item.created_at).slice(0, 10);
      if (days.has(key)) days.get(key).registrations += 1;
    }
    return [...days.values()];
  }, [data?.recent_registrations]);

  if (dashboard.isPending) return <LoadingState label="Loading your dashboard..." />;
  if (dashboard.isError) return <ErrorState message="Dashboard data is unavailable right now." onRetry={() => dashboard.refetch()} />;

  const columns = [
    { key: "participant_name", label: "Participant", render: (row) => <div className="dashboard-table__person"><strong>{row.participant_name || "Participant"}</strong><span>{row.participant_email}</span></div> },
    { key: "event_name", label: "Event" },
    { key: "ticket_category", label: "Ticket" },
    { key: "created_at", label: "Registered", render: (row) => formatDate(row.created_at) },
    { key: "registration_id", label: "Status", render: () => <StatusBadge status="registered" /> },
  ];

  return (
    <div className="page-stack">
      <PageHeader title="Good morning" description="Here’s what’s happening across your events." actions={<Button to="/events/new"><Plus size={17} />Create event</Button>} />
      <section className="dashboard-stats" aria-label="Organization statistics">
        <StatCard label="Total events" value={data.total_events} icon={CalendarDays} detail="Across your workspace" />
        <StatCard label="Active events" value={data.total_active_events} icon={Clock3} detail="Currently published" />
        <StatCard label="Registrations" value={data.total_registrations} icon={Users} detail="All-time total" />
        <StatCard label="Upcoming events" value={data.upcoming_events} icon={CalendarRange} detail="Scheduled ahead" />
      </section>
      <section className="dashboard-main-grid">
        <article className="chart-card card">
          <div className="row-between"><div><h2>Registration activity</h2><p>Recent registrations from the last 7 days</p></div><span className="chart-card__legend"><i />Registrations</span></div>
          <div className="chart-card__canvas">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={chartData} margin={{ top: 16, right: 12, left: -20, bottom: 0 }}>
                <CartesianGrid stroke="#e2e8f0" strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="day" axisLine={false} tickLine={false} tick={{ fill: "#64748b", fontSize: 12 }} />
                <YAxis allowDecimals={false} axisLine={false} tickLine={false} tick={{ fill: "#64748b", fontSize: 12 }} />
                <Tooltip />
                <Line type="monotone" dataKey="registrations" stroke="#4f46e5" strokeWidth={2.5} dot={{ r: 3, fill: "#4f46e5" }} activeDot={{ r: 5 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </article>
        <article className="recent-card card">
          <div className="row-between"><div><h2>Recent registrations</h2><p>Latest attendee activity</p></div><Users size={18} className="muted" /></div>
          {data.recent_registrations?.length ? (
            <DataTable columns={columns} rows={data.recent_registrations.slice(0, 5)} rowKey="registration_id" />
          ) : <p className="dashboard-empty-copy">Registrations will show up here once people sign up.</p>}
        </article>
      </section>
      <section className="dashboard-event-section">
        <div className="row-between"><div><h2>Upcoming events</h2><p>What’s on your calendar next</p></div><Link className="text-link" to="/events">View all events</Link></div>
        {eventsQuery.isPending ? <LoadingState label="Loading events..." /> : eventsQuery.isError ? <ErrorState message="Couldn't load events." onRetry={() => eventsQuery.refetch()} /> : upcoming.length ? <div className="dashboard-event-grid">{upcoming.map((event) => <EventCard key={event.id} event={event} />)}</div> : <EmptyState title="No upcoming events" description="Create an event to start welcoming attendees." action={<Button to="/events/new"><Plus size={16} />Create event</Button>} />}
      </section>
      <section className="dashboard-event-section">
        <div className="row-between"><div><h2>Past events</h2><p>A quick look back at your recent events</p></div></div>
        {past.length ? <div className="dashboard-event-grid">{past.map((event) => <EventCard key={event.id} event={event} />)}</div> : <p className="dashboard-empty-copy">Your past events will appear here.</p>}
      </section>
    </div>
  );
}
