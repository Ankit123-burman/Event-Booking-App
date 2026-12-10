import { useMemo } from "react";
import { ArrowLeft, LoaderCircle } from "lucide-react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { Link, useNavigate, useParams } from "react-router-dom";
import toast from "react-hot-toast";
import api, { getErrorMessage } from "../../api/client.js";
import Button from "../../components/Button.jsx";
import Input from "../../components/Input.jsx";
import DynamicFormRenderer from "../../components/DynamicFormRenderer.jsx";
import { ErrorState, LoadingState } from "../../components/AsyncState.jsx";
import { formatDate } from "../../utils/format.js";
import "./PublicPages.css";

const optionalText = (schema) => z.union([z.literal(""), schema]).optional();
const emptyFields = [];

export default function PublicRegistrationPage() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const eventQuery = useQuery({ queryKey: ["public-event", slug], queryFn: async () => (await api.get(`/public/events/${slug}`)).data.data });
  const fields = eventQuery.data?.registration_form?.fields || emptyFields;
  const schema = useMemo(() => {
    const answers = {};
    for (const field of fields) {
      let value;
      if (field.type === "number") value = z.number().finite();
      else if (field.type === "date") value = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Choose a valid date");
      else if (field.type === "email") value = z.string().email("Enter a valid email address");
      else if (["dropdown", "radio"].includes(field.type)) value = z.string().refine((item) => field.options?.includes(item), "Choose an available option");
      else if (field.type === "checkbox") value = z.array(z.string().refine((item) => field.options?.includes(item))).min(field.required ? 1 : 0);
      else if (field.type === "phone") value = z.string().regex(/^[+\d][\d\s().-]{5,29}$/, "Enter a valid phone number");
      else value = z.string();
      if (field.required && ["text", "textarea", "email", "phone", "date"].includes(field.type)) value = value.min(1, `${field.label} is required`);
      else if (!field.required && field.type !== "checkbox" && field.type !== "number") value = optionalText(value);
      else if (!field.required && field.type === "number") value = value.optional();
      answers[field.name] = value;
    }
    return z.object({
      participant: z.object({
        name: z.string().trim().min(1, "Enter your name").max(255),
        email: z.string().email("Enter a valid email address"),
        phone: z.union([z.literal(""), z.string().regex(/^[+\d][\d\s().-]{5,29}$/, "Enter a valid phone number")]).optional(),
      }),
      ticket_category_id: z.string().uuid("Choose a ticket category"),
      answers: z.object(answers),
    });
  }, [fields]);
  const { register, control, handleSubmit, formState: { errors } } = useForm({
    resolver: zodResolver(schema),
    defaultValues: { participant: { name: "", email: "", phone: "" }, ticket_category_id: "", answers: {} },
  });
  const registration = useMutation({
    mutationFn: (payload) => api.post(`/public/events/${slug}/registrations`, payload),
    onSuccess: ({ data }) => {
      const booking = data.data;
      const confirmation = { ...booking, event_date: eventQuery.data.event.event_date };
      sessionStorage.setItem("eventflow:last-registration", JSON.stringify(confirmation));
      navigate("/registration-confirmation", { replace: true, state: { confirmation } });
    },
    onError: (error) => toast.error(getErrorMessage(error, "Unable to complete registration.")),
  });

  if (eventQuery.isPending) return <LoadingState label="Loading registration form..." />;
  if (eventQuery.isError) return <div className="public-error"><ErrorState message="This event is unavailable." onRetry={() => eventQuery.refetch()} /><Link to={`/event/${slug}`} className="text-link">Back to event</Link></div>;
  const { event, ticket_categories: categories, registration: available } = eventQuery.data;
  if (!available.available) return <main className="public-page public-registration"><div className="public-page__top"><Link to={`/event/${slug}`} className="public-organizer-link"><ArrowLeft size={16} />Back to event</Link></div><div className="public-card card"><h1>Registration unavailable</h1><p>This event is not currently accepting registrations.</p></div></main>;
  const submit = (values) => {
    const answers = Object.fromEntries(Object.entries(values.answers || {}).filter(([, value]) => value !== "" && value !== undefined));
    registration.mutate({ ticket_category_id: values.ticket_category_id, participant: { ...values.participant, phone: values.participant.phone || null }, answers });
  };

  return (
    <main className="public-page public-registration">
      <div className="public-page__top"><Link to={`/event/${slug}`} className="public-organizer-link"><ArrowLeft size={16} />Back to event</Link><Link to="/login" className="public-brand"><span className="brand-mark">E</span>EventFlow</Link></div>
      <div className="public-registration__layout">
        <aside className="public-registration__summary card"><span className="eyebrow">Free registration</span><h1>{event.name}</h1><p>{formatDate(event.event_date)}{event.location ? ` · ${event.location}` : ""}</p><div className="public-registration__seats">{available.total_remaining_seats} seats remaining</div><p className="muted">No payment is required to register.</p></aside>
        <section className="public-card card">
          <div className="public-card__heading"><h2>{eventQuery.data.registration_form?.title || "Register for this event"}</h2>{eventQuery.data.registration_form?.description && <p>{eventQuery.data.registration_form.description}</p>}</div>
          <form className="stack" onSubmit={handleSubmit(submit)} noValidate>
            <Input label="Full name" autoComplete="name" placeholder="Your name" inputProps={register("participant.name")} error={errors.participant?.name?.message} />
            <Input label="Email address" type="email" autoComplete="email" placeholder="you@example.com" inputProps={register("participant.email")} error={errors.participant?.email?.message} />
            <Input label="Phone number (optional)" type="tel" autoComplete="tel" placeholder="+1 555 0100" inputProps={register("participant.phone")} error={errors.participant?.phone?.message} />
            <Input label="Ticket category" as="select" inputProps={register("ticket_category_id")} error={errors.ticket_category_id?.message}>
              <option value="">Choose a free ticket</option>
              {categories.map((category) => <option key={category.id} value={category.id} disabled={!category.remaining_seats}>{category.name} — {category.remaining_seats} left · Free</option>)}
            </Input>
            <DynamicFormRenderer fields={fields} register={register} control={control} errors={errors.answers} />
            <Button type="submit" disabled={registration.isPending}>{registration.isPending && <LoaderCircle className="loading-spin" size={16} />}Complete registration</Button>
            <p className="public-form-privacy">Your details are shared with the event organizer to manage your registration.</p>
          </form>
        </section>
      </div>
    </main>
  );
}
