import { useEffect } from "react";
import { ArrowLeft, LoaderCircle } from "lucide-react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useForm, useWatch } from "react-hook-form";
import { z } from "zod";
import { Link, useNavigate, useParams } from "react-router-dom";
import toast from "react-hot-toast";
import api, { getErrorMessage } from "../../api/client.js";
import Button from "../../components/Button.jsx";
import Input from "../../components/Input.jsx";
import PageHeader from "../../components/PageHeader.jsx";
import { ErrorState, LoadingState } from "../../components/AsyncState.jsx";
import "./EventFormPage.css";

const schema = z.object({
  name: z.string().trim().min(1, "Event name is required").max(255),
  description: z.string().optional(),
  category: z.string().optional(),
  event_date: z.string().min(1, "Choose an event date"),
  start_time: z.string().min(1, "Choose a start time"),
  end_time: z.string().min(1, "Choose an end time"),
  registration_start: z.string().min(1, "Choose when registration opens"),
  registration_end: z.string().min(1, "Choose when registration closes"),
  event_mode: z.enum(["online", "offline"]),
  location: z.string().optional(),
  capacity: z.coerce.number().int().positive("Capacity must be at least 1"),
}).superRefine((values, context) => {
  if (values.end_time <= values.start_time) context.addIssue({ code: "custom", path: ["end_time"], message: "End time must be after start time" });
  if (values.registration_end <= values.registration_start) context.addIssue({ code: "custom", path: ["registration_end"], message: "Registration end must be after its start" });
  if (values.event_mode === "offline" && !values.location.trim()) context.addIssue({ code: "custom", path: ["location"], message: "Location is required for in-person events" });
});

const localDateTime = (value) => String(value || "").replace(" ", "T").slice(0, 16);
const sqlDateTime = (value) => `${value.replace("T", " ")}:00`;

export default function EventFormPage() {
  const { eventId } = useParams();
  const isEdit = Boolean(eventId);
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const eventQuery = useQuery({
    queryKey: ["event", eventId],
    queryFn: async () => (await api.get(`/events/${eventId}`)).data.data,
    enabled: isEdit,
  });
  const { register, handleSubmit, reset, control, formState: { errors } } = useForm({
    resolver: zodResolver(schema),
    defaultValues: { name: "", description: "", category: "", event_date: "", start_time: "", end_time: "", registration_start: "", registration_end: "", event_mode: "online", location: "", capacity: 100 },
  });
  const mode = useWatch({ control, name: "event_mode" });
  useEffect(() => {
    if (eventQuery.data) reset({
      ...eventQuery.data,
      registration_start: localDateTime(eventQuery.data.registration_start),
      registration_end: localDateTime(eventQuery.data.registration_end),
      event_date: String(eventQuery.data.event_date).slice(0, 10),
      start_time: String(eventQuery.data.start_time).slice(0, 5),
      end_time: String(eventQuery.data.end_time).slice(0, 5),
    });
  }, [eventQuery.data, reset]);

  const save = useMutation({
    mutationFn: (payload) => isEdit ? api.put(`/events/${eventId}`, payload) : api.post("/events", payload),
    onSuccess: async (response) => {
      await queryClient.invalidateQueries({ queryKey: ["events"] });
      toast.success(isEdit ? "Event updated." : "Event created as a draft.");
      const targetId = eventId || response.data.data.id;
      navigate(`/events/${targetId}`, { replace: true });
    },
    onError: (error) => toast.error(getErrorMessage(error, "Unable to save this event.")),
  });

  const submit = (values) => save.mutate({
    ...values,
    name: values.name.trim(),
    description: values.description || null,
    category: values.category || null,
    location: values.location || null,
    registration_start: sqlDateTime(values.registration_start),
    registration_end: sqlDateTime(values.registration_end),
  });

  if (isEdit && eventQuery.isPending) return <LoadingState label="Loading event details..." />;
  if (isEdit && eventQuery.isError) return <ErrorState message="Couldn't load this event for editing." onRetry={() => eventQuery.refetch()} />;

  return (
    <div className="page-stack">
      <PageHeader
        title={isEdit ? "Edit event" : "Create an event"}
        description={isEdit ? "Update event details. Changes are saved to your event." : "Add the details attendees need to know."}
        back={<Link className="event-form__back" to={isEdit ? `/events/${eventId}` : "/events"} aria-label="Go back"><ArrowLeft size={18} /></Link>}
      />
      <form className="event-form card" onSubmit={handleSubmit(submit)} noValidate>
        <section className="event-form__section">
          <div className="event-form__section-heading"><span>01</span><div><h2>Event details</h2><p>Tell people what your event is about.</p></div></div>
          <div className="event-form__fields">
            <Input className="event-form__full" label="Event name" placeholder="e.g. Product Design Summit" inputProps={register("name")} error={errors.name?.message} />
            <Input label="Category" placeholder="e.g. Technology, Community" inputProps={register("category")} error={errors.category?.message} />
            <Input label="Event format" as="select" inputProps={register("event_mode")} error={errors.event_mode?.message}>
              <option value="online">Online</option><option value="offline">In person</option>
            </Input>
            <Input className="event-form__full" label="Description" as="textarea" placeholder="Share a short overview of your event." inputProps={register("description")} error={errors.description?.message} />
            {mode === "offline" && <Input className="event-form__full" label="Location" placeholder="Venue, city or address" inputProps={register("location")} error={errors.location?.message} />}
          </div>
        </section>
        <section className="event-form__section">
          <div className="event-form__section-heading"><span>02</span><div><h2>Schedule & capacity</h2><p>Set the timing and attendee limit.</p></div></div>
          <div className="event-form__fields">
            <Input label="Event date" type="date" inputProps={register("event_date")} error={errors.event_date?.message} />
            <Input label="Maximum capacity" type="number" min="1" inputProps={register("capacity", { valueAsNumber: true })} error={errors.capacity?.message} />
            <Input label="Start time" type="time" inputProps={register("start_time")} error={errors.start_time?.message} />
            <Input label="End time" type="time" inputProps={register("end_time")} error={errors.end_time?.message} />
          </div>
        </section>
        <section className="event-form__section">
          <div className="event-form__section-heading"><span>03</span><div><h2>Registration window</h2><p>Choose when free registration is open.</p></div></div>
          <div className="event-form__fields">
            <Input label="Registration opens" type="datetime-local" inputProps={register("registration_start")} error={errors.registration_start?.message} />
            <Input label="Registration closes" type="datetime-local" inputProps={register("registration_end")} error={errors.registration_end?.message} />
          </div>
        </section>
        <div className="event-form__footer">
          <p>Events are saved as drafts. Publish them from the event workspace when ready.</p>
          <div className="row">
            <Button variant="secondary" to={isEdit ? `/events/${eventId}` : "/events"}>Cancel</Button>
            <Button type="submit" disabled={save.isPending}>{save.isPending && <LoaderCircle className="loading-spin" size={16} />}{isEdit ? "Save changes" : "Create event"}</Button>
          </div>
        </div>
      </form>
    </div>
  );
}
