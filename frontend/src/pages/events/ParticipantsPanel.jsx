import { useState } from "react";
import { Download, Search } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import toast from "react-hot-toast";
import api, { getErrorMessage } from "../../api/client.js";
import DataTable from "../../components/DataTable.jsx";
import Input from "../../components/Input.jsx";
import Modal from "../../components/Modal.jsx";
import StatusBadge from "../../components/StatusBadge.jsx";
import Button from "../../components/Button.jsx";
import { EmptyState, ErrorState, LoadingState } from "../../components/AsyncState.jsx";
import { formatDate } from "../../utils/format.js";
import "./ParticipantsPanel.css";

export default function ParticipantsPanel({ eventId }) {
  const [filters, setFilters] = useState({ search: "", category_id: "", from: "", to: "" });
  const [selectedId, setSelectedId] = useState("");
  const params = new URLSearchParams();
  Object.entries(filters).forEach(([key, value]) => { if (value) params.set(key, value); });
  const participants = useQuery({
    queryKey: ["participants", eventId, filters],
    queryFn: async () => (await api.get(`/events/${eventId}/participants?${params}`)).data,
  });
  const categories = useQuery({
    queryKey: ["ticket-categories", eventId],
    queryFn: async () => (await api.get(`/events/${eventId}/ticket-categories`)).data.data,
  });
  const details = useQuery({
    queryKey: ["participant", eventId, selectedId],
    queryFn: async () => (await api.get(`/events/${eventId}/participants/${selectedId}`)).data.data,
    enabled: Boolean(selectedId),
  });

  const downloadCsv = async () => {
    try {
      const { data } = await api.get(`/events/${eventId}/participants/export.csv?${params}`, { responseType: "blob" });
      const url = URL.createObjectURL(data);
      const link = document.createElement("a");
      link.href = url;
      link.download = `${eventId}-participants.csv`;
      link.click();
      URL.revokeObjectURL(url);
    } catch (error) {
      toast.error(getErrorMessage(error, "Unable to export participants."));
    }
  };

  const columns = [
    { key: "id", label: "Registration ID", render: (row) => <button className="participant-id" onClick={() => setSelectedId(row.id)}>{row.id.slice(0, 8)}…</button> },
    { key: "participant", label: "Participant", render: (row) => <div className="participant-name"><strong>{row.participant?.name}</strong><span>{row.participant?.email}</span></div> },
    { key: "phone", label: "Phone", render: (row) => row.participant?.phone || "—" },
    { key: "ticket_category_name", label: "Ticket" },
    { key: "created_at", label: "Registered", render: (row) => formatDate(row.created_at, { dateStyle: "medium", timeStyle: "short" }) },
    { key: "status", label: "Status", render: () => <StatusBadge status="registered" /> },
  ];

  return (
    <section className="page-stack">
      <header className="panel-heading">
        <div><h2>Participants</h2><p>{participants.data?.total ?? "—"} registrations for this event.</p></div>
        <Button variant="secondary" onClick={downloadCsv}><Download size={16} />Export CSV</Button>
      </header>
      <div className="participant-filters card">
        <label className="participant-search"><Search size={16} /><input value={filters.search} onChange={(event) => setFilters((current) => ({ ...current, search: event.target.value }))} placeholder="Search name, email or phone" aria-label="Search participants" /></label>
        <select value={filters.category_id} onChange={(event) => setFilters((current) => ({ ...current, category_id: event.target.value }))} aria-label="Filter by ticket category">
          <option value="">All ticket categories</option>{(categories.data || []).map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}
        </select>
        <Input label="From" type="date" inputProps={{ value: filters.from, onChange: (event) => setFilters((current) => ({ ...current, from: event.target.value })) }} />
        <Input label="To" type="date" inputProps={{ value: filters.to, onChange: (event) => setFilters((current) => ({ ...current, to: event.target.value })) }} />
      </div>
      {participants.isPending ? <LoadingState label="Loading participants..." /> : participants.isError ? <ErrorState message="Couldn't load participants." onRetry={() => participants.refetch()} /> : participants.data.data.length ? <DataTable columns={columns} rows={participants.data.data} /> : <EmptyState title="No registrations found" description="Registrations will show up here when attendees sign up." />}
      {selectedId && <Modal title="Participant details" wide onClose={() => setSelectedId("")}>
        {details.isPending ? <LoadingState label="Loading participant details..." /> : details.isError ? <ErrorState message="Couldn't load participant details." onRetry={() => details.refetch()} /> : (
          <div className="participant-details">
            <div className="participant-details__summary"><strong>{details.data.participant?.name}</strong><span>{details.data.participant?.email}</span><span>{details.data.participant?.phone || "No phone number"}</span><span>Ticket: {details.data.ticket_category_name}</span><span>Registered {formatDate(details.data.created_at, { dateStyle: "long", timeStyle: "short" })}</span></div>
            <h3>Registration answers</h3>
            {Object.keys(details.data.answers || {}).length ? <dl>{Object.entries(details.data.answers).map(([key, value]) => <div key={key}><dt>{key.replaceAll("_", " ")}</dt><dd>{Array.isArray(value) ? value.join(", ") : String(value)}</dd></div>)}</dl> : <p className="muted">No custom answers were submitted.</p>}
          </div>
        )}
      </Modal>}
    </section>
  );
}
