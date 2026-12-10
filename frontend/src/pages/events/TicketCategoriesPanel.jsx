import { useState } from "react";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import api, { getErrorMessage } from "../../api/client.js";
import Button from "../../components/Button.jsx";
import DataTable from "../../components/DataTable.jsx";
import Input from "../../components/Input.jsx";
import Modal from "../../components/Modal.jsx";
import StatusBadge from "../../components/StatusBadge.jsx";
import { EmptyState, ErrorState, LoadingState } from "../../components/AsyncState.jsx";
import "./TicketCategoriesPanel.css";

const schema = z.object({
  name: z.string().trim().min(1, "Enter a category name").max(100),
  capacity: z.coerce.number().int().positive("Capacity must be at least 1"),
});

export default function TicketCategoriesPanel({ eventId, eventCapacity }) {
  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const queryClient = useQueryClient();
  const categories = useQuery({
    queryKey: ["ticket-categories", eventId],
    queryFn: async () => (await api.get(`/events/${eventId}/ticket-categories`)).data.data,
  });
  const { register, handleSubmit, reset, formState: { errors } } = useForm({ resolver: zodResolver(schema) });
  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: ["ticket-categories", eventId] });
    queryClient.invalidateQueries({ queryKey: ["event-dashboard", eventId] });
  };
  const save = useMutation({
    mutationFn: (values) => editing?.id
      ? api.put(`/events/${eventId}/ticket-categories/${editing.id}`, values)
      : api.post(`/events/${eventId}/ticket-categories`, values),
    onSuccess: () => { toast.success(editing?.id ? "Category updated." : "Category added."); setEditing(null); invalidate(); },
    onError: (error) => toast.error(getErrorMessage(error, "Unable to save this ticket category.")),
  });
  const remove = useMutation({
    mutationFn: (id) => api.delete(`/events/${eventId}/ticket-categories/${id}`),
    onSuccess: () => { toast.success("Category deleted."); setDeleting(null); invalidate(); },
    onError: (error) => toast.error(getErrorMessage(error, "Unable to delete this category.")),
  });
  const openNew = () => { reset({ name: "", capacity: "" }); setEditing({}); };
  const openEdit = (category) => { reset({ name: category.name, capacity: Number(category.capacity) }); setEditing(category); };

  const columns = [
    { key: "name", label: "Category", render: (row) => <div className="ticket-category__name"><span className="ticket-category__dot" /><strong>{row.name}</strong></div> },
    { key: "capacity", label: "Quantity" },
    { key: "registered", label: "Registered" },
    { key: "remaining_seats", label: "Remaining", render: (row) => <StatusBadge status={Number(row.remaining_seats) ? "available" : "closed"} /> },
    { key: "actions", label: "Actions", render: (row) => <div className="row"><button className="icon-button" aria-label={`Edit ${row.name}`} onClick={() => openEdit(row)}><Pencil size={16} /></button><button className="icon-button ticket-category__delete" aria-label={`Delete ${row.name}`} onClick={() => setDeleting(row)}><Trash2 size={16} /></button></div> },
  ];

  return (
    <section className="page-stack">
      <header className="panel-heading">
        <div><h2>Ticket categories</h2><p>Every ticket is free. Category capacity cannot exceed event capacity ({eventCapacity}).</p></div>
        <Button onClick={openNew}><Plus size={16} />Add category</Button>
      </header>
      {categories.isPending ? <LoadingState label="Loading ticket categories..." /> : categories.isError ? <ErrorState message="Couldn't load ticket categories." onRetry={() => categories.refetch()} /> : categories.data.length ? <DataTable columns={columns} rows={categories.data} /> : <EmptyState title="No ticket categories yet" description="Add a category to let attendees choose their registration type." action={<Button onClick={openNew}><Plus size={16} />Add category</Button>} />}
      {editing && (
        <Modal title={editing.id ? "Edit ticket category" : "Add ticket category"} onClose={() => setEditing(null)}>
          <form className="stack" onSubmit={handleSubmit((values) => save.mutate({ name: values.name.trim(), capacity: values.capacity }))} noValidate>
            <Input label="Category name" placeholder="General admission" inputProps={register("name")} error={errors.name?.message} />
            <Input label="Quantity" type="number" min="1" inputProps={register("capacity", { valueAsNumber: true })} error={errors.capacity?.message} />
            <div className="row row-end"><Button variant="secondary" onClick={() => setEditing(null)}>Cancel</Button><Button type="submit" disabled={save.isPending}>{save.isPending ? "Saving..." : "Save category"}</Button></div>
          </form>
        </Modal>
      )}
      {deleting && (
        <Modal title="Delete ticket category?" onClose={() => setDeleting(null)}>
          <div className="stack"><p className="muted">Delete <strong>{deleting.name}</strong>? Existing registrations prevent deleting a category.</p><div className="row row-end"><Button variant="secondary" onClick={() => setDeleting(null)}>Cancel</Button><Button variant="danger" disabled={remove.isPending} onClick={() => remove.mutate(deleting.id)}>Delete</Button></div></div>
        </Modal>
      )}
    </section>
  );
}
