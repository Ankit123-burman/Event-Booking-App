import { useState } from "react";
import { closestCenter, DndContext } from "@dnd-kit/core";
import { SortableContext, arrayMove, useSortable, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { Eye, GripVertical, Plus, Trash2 } from "lucide-react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import api, { getErrorMessage } from "../../api/client.js";
import Button from "../../components/Button.jsx";
import Input from "../../components/Input.jsx";
import Modal from "../../components/Modal.jsx";
import LandingPageRenderer from "../../components/LandingPageRenderer.jsx";
import { ErrorState, LoadingState } from "../../components/AsyncState.jsx";
import "./LandingBuilderPanel.css";

const sectionTypes = ["about", "schedule", "speakers", "sponsors", "venue", "faqs", "contact"];
const newSection = (type) => ({
  id: crypto.randomUUID(),
  type,
  title: type[0].toUpperCase() + type.slice(1),
  enabled: true,
  content: { body: "" },
});
const defaultPage = (event) => ({
  title: event.name || "",
  description: event.description || "",
  banner_url: "",
  slug: event.slug || "",
  theme_config: { primaryColor: "#4f46e5", backgroundColor: "#ffffff", fontFamily: "Inter, sans-serif" },
  sections: [],
});

function SortableSection({ section, index, onChange, onRemove }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: section.id });
  return (
    <article ref={setNodeRef} className={`builder-section card${isDragging ? " is-dragging" : ""}`} style={{ transform: CSS.Transform.toString(transform), transition }}>
      <div className="builder-section__top">
        <button className="builder-section__drag" aria-label={`Reorder ${section.title}`} {...attributes} {...listeners}><GripVertical size={18} /></button>
        <span className="builder-section__number">{String(index + 1).padStart(2, "0")}</span>
        <strong>{section.title || section.type}</strong>
        <label className="toggle"><input type="checkbox" checked={section.enabled !== false} onChange={(event) => onChange({ ...section, enabled: event.target.checked })} /><span>Visible</span></label>
        <button className="icon-button builder-section__remove" aria-label={`Remove ${section.title}`} onClick={() => onRemove(section.id)}><Trash2 size={16} /></button>
      </div>
      <div className="builder-section__fields">
        <Input label="Section heading" value={section.title || ""} onChange={(event) => onChange({ ...section, title: event.target.value })} />
        <Input label="Section content" as="textarea" value={section.content?.body || ""} placeholder="Write the content for this section." onChange={(event) => onChange({ ...section, content: { ...section.content, body: event.target.value } })} />
        <Input label="Image URL (optional)" type="url" value={section.content?.image_url || ""} placeholder="https://example.com/image.jpg" onChange={(event) => onChange({ ...section, content: { ...section.content, image_url: event.target.value } })} />
      </div>
    </article>
  );
}

export default function LandingBuilderPanel({ event }) {
  const eventId = event.id;
  const queryClient = useQueryClient();
  const [pageDraft, setPageDraft] = useState(null);
  const [newType, setNewType] = useState("about");
  const [previewOpen, setPreviewOpen] = useState(false);
  const landingQuery = useQuery({
    queryKey: ["landing-page", eventId],
    queryFn: async () => {
      try { return (await api.get(`/events/${eventId}/landing-page`)).data.data; }
      catch (error) { if (error.response?.status === 404) return null; throw error; }
    },
  });
  const page = pageDraft || landingQuery.data || defaultPage(event);
  const setPage = (next) => setPageDraft((current) => typeof next === "function" ? next(current || landingQuery.data || defaultPage(event)) : next);
  const invalidate = () => queryClient.invalidateQueries({ queryKey: ["landing-page", eventId] });
  const save = useMutation({
    mutationFn: async (payload) => {
      if (landingQuery.data?.id) return api.put(`/events/${eventId}/landing-page`, payload);
      return api.post(`/events/${eventId}/landing-page`, payload);
    },
    onSuccess: async () => { toast.success("Landing page saved."); await invalidate(); },
    onError: (error) => toast.error(getErrorMessage(error, "Unable to save the landing page.")),
  });
  const publish = useMutation({
    mutationFn: async (published) => {
      if (!landingQuery.data?.id) await save.mutateAsync(page);
      return api.patch(`/events/${eventId}/landing-page/publish`, { published });
    },
    onSuccess: async (_data, published) => { toast.success(published ? "Landing page published." : "Landing page unpublished."); await invalidate(); },
    onError: (error) => toast.error(getErrorMessage(error, "Unable to publish the landing page.")),
  });

  const updateSection = (nextSection) => setPage((current) => ({ ...current, sections: current.sections.map((section) => section.id === nextSection.id ? nextSection : section) }));
  const reorder = ({ active, over }) => {
    if (!over || active.id === over.id) return;
    setPage((current) => {
      const oldIndex = current.sections.findIndex((section) => section.id === active.id);
      const newIndex = current.sections.findIndex((section) => section.id === over.id);
      return { ...current, sections: arrayMove(current.sections, oldIndex, newIndex).map((section, order) => ({ ...section, order })) };
    });
  };

  if (landingQuery.isPending) return <LoadingState label="Loading landing page..." />;
  if (landingQuery.isError) return <ErrorState message="Couldn't load landing page settings." onRetry={() => landingQuery.refetch()} />;

  return (
    <section className="page-stack">
      <header className="panel-heading">
        <div><h2>Landing page builder</h2><p>Arrange event sections and preview the public page as you edit.</p></div>
        <div className="row"><Button variant="secondary" onClick={() => setPreviewOpen(true)}><Eye size={16} />Preview</Button><Button variant="secondary" disabled={save.isPending} onClick={() => save.mutate(page)}>{save.isPending ? "Saving..." : "Save"}</Button><Button disabled={publish.isPending || save.isPending} onClick={() => publish.mutate(!landingQuery.data?.is_published)}>{landingQuery.data?.is_published ? "Unpublish page" : "Publish page"}</Button></div>
      </header>
      <div className="landing-builder">
        <div className="landing-builder__editor">
          <section className="builder-panel card">
            <div className="builder-panel__heading"><span className="eyebrow">Hero section</span><p>The event hero is created from these page details.</p></div>
            <div className="stack">
              <Input label="Page title" value={page.title || ""} onChange={(event) => setPage((current) => ({ ...current, title: event.target.value }))} />
              <Input label="Introduction" as="textarea" value={page.description || ""} onChange={(event) => setPage((current) => ({ ...current, description: event.target.value }))} />
              <Input label="Banner image URL" type="url" value={page.banner_url || ""} onChange={(event) => setPage((current) => ({ ...current, banner_url: event.target.value }))} placeholder="https://example.com/banner.jpg" />
            </div>
          </section>
          <section className="builder-panel card">
            <div className="builder-panel__heading"><span className="eyebrow">Theme</span><p>Keep the look simple and consistent with your event.</p></div>
            <div className="theme-controls">
              <label className="theme-color"><span>Accent color</span><input type="color" value={page.theme_config?.primaryColor || "#4f46e5"} onChange={(event) => setPage((current) => ({ ...current, theme_config: { ...current.theme_config, primaryColor: event.target.value } }))} /></label>
              <label className="theme-color"><span>Page background</span><input type="color" value={page.theme_config?.backgroundColor || "#ffffff"} onChange={(event) => setPage((current) => ({ ...current, theme_config: { ...current.theme_config, backgroundColor: event.target.value } }))} /></label>
              <Input label="Font family" as="select" value={page.theme_config?.fontFamily || "Inter, sans-serif"} onChange={(event) => setPage((current) => ({ ...current, theme_config: { ...current.theme_config, fontFamily: event.target.value } }))}>
                <option value="Inter, sans-serif">Inter</option><option value="Georgia, serif">Georgia</option><option value="Arial, sans-serif">Arial</option>
              </Input>
            </div>
          </section>
          <section className="builder-panel card">
            <div className="row-between"><div className="builder-panel__heading"><span className="eyebrow">Page sections</span><p>Drag sections to change their order.</p></div><span className="builder-count">{page.sections.length}</span></div>
            <div className="builder-add-section"><select value={newType} onChange={(event) => setNewType(event.target.value)} aria-label="Section type">{sectionTypes.map((type) => <option key={type} value={type}>{type[0].toUpperCase() + type.slice(1)}</option>)}</select><Button size="sm" variant="secondary" onClick={() => setPage((current) => ({ ...current, sections: [...current.sections, { ...newSection(newType), order: current.sections.length }] }))}><Plus size={15} />Add section</Button></div>
            {page.sections.length ? (
              <DndContext collisionDetection={closestCenter} onDragEnd={reorder}>
                <SortableContext items={page.sections.map((section) => section.id)} strategy={verticalListSortingStrategy}>
                  <div className="builder-section-list">{page.sections.map((section, index) => <SortableSection key={section.id} section={section} index={index} onChange={updateSection} onRemove={(id) => setPage((current) => ({ ...current, sections: current.sections.filter((item) => item.id !== id).map((item, order) => ({ ...item, order })) }))} />)}</div>
                </SortableContext>
              </DndContext>
            ) : <p className="builder-empty">Add a section to begin building your event page.</p>}
          </section>
        </div>
        <aside className="landing-builder__preview">
          <div className="landing-builder__preview-heading"><span className="eyebrow">Live preview</span><span className="preview-device">Desktop</span></div>
          <div className="landing-builder__frame"><LandingPageRenderer event={event} landingPage={page} preview /></div>
        </aside>
      </div>
      {previewOpen && <Modal title="Landing page preview" wide onClose={() => setPreviewOpen(false)}><div className="preview-modal"><LandingPageRenderer event={event} landingPage={page} preview /></div></Modal>}
    </section>
  );
}
