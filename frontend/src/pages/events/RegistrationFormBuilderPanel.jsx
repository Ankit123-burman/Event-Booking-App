import { useState } from "react";
import { ArrowDown, ArrowUp, Eye, Plus, Trash2 } from "lucide-react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import api, { getErrorMessage } from "../../api/client.js";
import Button from "../../components/Button.jsx";
import DynamicFormRenderer from "../../components/DynamicFormRenderer.jsx";
import Input from "../../components/Input.jsx";
import { ErrorState, LoadingState } from "../../components/AsyncState.jsx";
import { slugify } from "../../utils/format.js";
import "./RegistrationFormBuilderPanel.css";

const fieldTypes = ["text", "textarea", "email", "phone", "number", "dropdown", "radio", "checkbox", "date"];
const choiceTypes = new Set(["dropdown", "radio", "checkbox"]);
const makeField = (index) => ({
  id: crypto.randomUUID(),
  name: `question_${index + 1}`,
  label: `Question ${index + 1}`,
  type: "text",
  required: false,
});

export default function RegistrationFormBuilderPanel({ eventId }) {
  const queryClient = useQueryClient();
  const [formDraft, setFormDraft] = useState(null);
  const [preview, setPreview] = useState(false);
  const formQuery = useQuery({
    queryKey: ["registration-form", eventId],
    queryFn: async () => {
      try { return (await api.get(`/events/${eventId}/registration-form`)).data.data; }
      catch (error) { if (error.response?.status === 404) return null; throw error; }
    },
  });
  const form = formDraft || formQuery.data || { title: "Event Registration", description: "", fields: [] };
  const setForm = (next) => setFormDraft((current) => typeof next === "function" ? next(current || formQuery.data || { title: "Event Registration", description: "", fields: [] }) : next);
  const save = useMutation({
    mutationFn: (payload) => formQuery.data?.id
      ? api.put(`/events/${eventId}/registration-form`, payload)
      : api.post(`/events/${eventId}/registration-form`, payload),
    onSuccess: async () => {
      toast.success("Registration form saved.");
      await queryClient.invalidateQueries({ queryKey: ["registration-form", eventId] });
    },
    onError: (error) => toast.error(getErrorMessage(error, "Unable to save the registration form.")),
  });

  const changeField = (id, change) => setForm((current) => ({ ...current, fields: current.fields.map((field) => field.id === id ? { ...field, ...change } : field) }));
  const moveField = (index, direction) => setForm((current) => {
    const next = [...current.fields];
    const target = index + direction;
    if (target < 0 || target >= next.length) return current;
    [next[index], next[target]] = [next[target], next[index]];
    return { ...current, fields: next };
  });
  const addField = () => setForm((current) => ({ ...current, fields: [...current.fields, makeField(current.fields.length)] }));
  const updateType = (field, type) => changeField(field.id, {
    type,
    ...(choiceTypes.has(type) ? { options: field.options?.length ? field.options : ["Option 1", "Option 2"] } : { options: undefined }),
  });
  const submit = () => save.mutate({
    title: form.title || "Event Registration",
    description: form.description || null,
    fields: form.fields.map((field) => ({
      ...field,
      ...(choiceTypes.has(field.type) ? { options: (field.options || []).filter(Boolean) } : {}),
    })),
  });

  if (formQuery.isPending) return <LoadingState label="Loading registration form..." />;
  if (formQuery.isError) return <ErrorState message="Couldn't load registration form settings." onRetry={() => formQuery.refetch()} />;

  return (
    <section className="page-stack">
      <header className="panel-heading">
        <div><h2>Registration form</h2><p>Collect attendee details and custom answers. Name and email are collected automatically.</p></div>
        <div className="row"><Button variant="secondary" onClick={() => setPreview((value) => !value)}><Eye size={16} />{preview ? "Edit fields" : "Preview"}</Button><Button disabled={save.isPending} onClick={submit}>{save.isPending ? "Saving..." : "Save form"}</Button></div>
      </header>
      <div className="form-builder">
        <div className="form-builder__editor">
          <section className="builder-panel card">
            <Input label="Form title" value={form.title || ""} onChange={(event) => setForm((current) => ({ ...current, title: event.target.value }))} />
            <Input label="Form description" as="textarea" value={form.description || ""} onChange={(event) => setForm((current) => ({ ...current, description: event.target.value }))} />
          </section>
          {!preview && <section className="builder-panel card">
            <div className="row-between"><div><span className="eyebrow">Custom fields</span><p className="form-builder__help">Use a unique lowercase field key; personal information has reserved keys.</p></div><Button variant="secondary" size="sm" onClick={addField}><Plus size={15} />Add field</Button></div>
            {form.fields.length ? <div className="form-builder__fields">
              {form.fields.map((field, index) => (
                <article className="form-builder__field card" key={field.id}>
                  <div className="form-builder__field-top">
                    <strong>Field {index + 1}</strong>
                    <div className="row">
                      <button className="icon-button" disabled={index === 0} aria-label="Move field up" onClick={() => moveField(index, -1)}><ArrowUp size={15} /></button>
                      <button className="icon-button" disabled={index === form.fields.length - 1} aria-label="Move field down" onClick={() => moveField(index, 1)}><ArrowDown size={15} /></button>
                      <button className="icon-button form-builder__remove" aria-label="Remove field" onClick={() => setForm((current) => ({ ...current, fields: current.fields.filter((item) => item.id !== field.id) }))}><Trash2 size={15} /></button>
                    </div>
                  </div>
                  <div className="form-builder__field-grid">
                    <Input label="Question label" value={field.label} onChange={(event) => changeField(field.id, { label: event.target.value })} />
                    <Input label="Field key" value={field.name} onChange={(event) => changeField(field.id, { name: slugify(event.target.value).slice(0, 64) })} hint="Use lowercase letters, numbers and underscores." />
                    <Input label="Field type" as="select" value={field.type} onChange={(event) => updateType(field, event.target.value)}>{fieldTypes.map((type) => <option value={type} key={type}>{type[0].toUpperCase() + type.slice(1)}</option>)}</Input>
                    <label className="required-field"><input type="checkbox" checked={field.required} onChange={(event) => changeField(field.id, { required: event.target.checked })} />Required field</label>
                    {choiceTypes.has(field.type) && <Input className="form-builder__field-full" label="Options (one per line)" as="textarea" value={(field.options || []).join("\n")} onChange={(event) => changeField(field.id, { options: event.target.value.split("\n").map((option) => option.trim()).filter(Boolean) })} />}
                  </div>
                </article>
              ))}
            </div> : <p className="builder-empty">No custom fields yet. Add one to collect more information.</p>}
          </section>}
        </div>
        <aside className="form-builder__preview card">
          <span className="eyebrow">Form preview</span>
          <div className="form-builder__preview-card">
            <h2>{form.title || "Event Registration"}</h2>
            {form.description && <p>{form.description}</p>}
            <Input label="Full name" inputProps={{ disabled: true, placeholder: "Your name" }} />
            <Input label="Email address" type="email" inputProps={{ disabled: true, placeholder: "you@example.com" }} />
            <Input label="Phone number (optional)" type="tel" inputProps={{ disabled: true, placeholder: "Phone number" }} />
            <DynamicFormRenderer fields={form.fields} preview />
          </div>
        </aside>
      </div>
    </section>
  );
}
