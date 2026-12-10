import { useMemo, useState } from "react";
import { Search, Plus } from "lucide-react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import api, { getErrorMessage } from "../../api/client.js";
import Button from "../../components/Button.jsx";
import Modal from "../../components/Modal.jsx";
import PageHeader from "../../components/PageHeader.jsx";
import EventCard from "../../components/EventCard.jsx";
import { EmptyState, ErrorState, LoadingState } from "../../components/AsyncState.jsx";
import "./EventsPage.css";

export default function EventsPage() {
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");
  const [pendingDelete, setPendingDelete] = useState(null);
  const queryClient = useQueryClient();
  const events = useQuery({ queryKey: ["events"], queryFn: async () => (await api.get("/events")).data.data });
  const refresh = () => queryClient.invalidateQueries({ queryKey: ["events"] });
  const deleteMutation = useMutation({
    mutationFn: (id) => api.delete(`/events/${id}`),
    onSuccess: () => { toast.success("Event deleted."); setPendingDelete(null); refresh(); },
    onError: (error) => toast.error(getErrorMessage(error, "Unable to delete this event.")),
  });
  const statusMutation = useMutation({
    mutationFn: ({ id, nextStatus }) => api.patch(`/events/${id}/publish`, { status: nextStatus }),
    onSuccess: (_data, variables) => { toast.success(variables.nextStatus === "published" ? "Event published." : "Event moved to draft."); refresh(); },
    onError: (error) => toast.error(getErrorMessage(error, "Unable to update event status.")),
  });
  const filtered = useMemo(() => (events.data || []).filter((event) => {
    const matchesText = event.name.toLowerCase().includes(search.toLowerCase());
    return matchesText && (status === "all" || event.status === status);
  }), [events.data, search, status]);

  return (
    <div className="page-stack">
      <PageHeader title="Events" description="Create, organize and track all your events." actions={<Button to="/events/new"><Plus size={17} />Create event</Button>} />
      <section className="events-toolbar card">
        <label className="events-search">
          <Search size={17} aria-hidden="true" />
          <input id="event-search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search events" aria-label="Search events" />
        </label>
        <select value={status} onChange={(event) => setStatus(event.target.value)} aria-label="Filter by status" className="events-toolbar__filter">
          <option value="all">All statuses</option><option value="published">Published</option><option value="draft">Draft</option>
        </select>
      </section>
      {events.isPending ? <LoadingState label="Loading your events..." /> : events.isError ? <ErrorState message="We couldn't load your events." onRetry={() => events.refetch()} /> : filtered.length ? (
        <div className="events-grid">
          {filtered.map((event) => <EventCard key={event.id} event={event} onDelete={setPendingDelete} onToggle={(item) => statusMutation.mutate({ id: item.id, nextStatus: item.status === "published" ? "draft" : "published" })} />)}
        </div>
      ) : <EmptyState title={search || status !== "all" ? "No matching events" : "Your events start here"} description={search || status !== "all" ? "Try a different search or status filter." : "Create your first event to get started."} action={!search && status === "all" && <Button to="/events/new"><Plus size={16} />Create event</Button>} />}
      {pendingDelete && (
        <Modal title="Delete event?" onClose={() => setPendingDelete(null)}>
          <div className="stack">
            <p className="muted">Delete <strong>{pendingDelete.name}</strong>? This action cannot be undone.</p>
            <div className="row row-end">
              <Button variant="secondary" onClick={() => setPendingDelete(null)}>Cancel</Button>
              <Button variant="danger" disabled={deleteMutation.isPending} onClick={() => deleteMutation.mutate(pendingDelete.id)}>Delete event</Button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}
