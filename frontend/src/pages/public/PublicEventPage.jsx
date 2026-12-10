import { Link, useNavigate, useParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { ArrowRight, Clock3, Users } from "lucide-react";
import api from "../../api/client.js";
import LandingPageRenderer from "../../components/LandingPageRenderer.jsx";
import Button from "../../components/Button.jsx";
import StatusBadge from "../../components/StatusBadge.jsx";
import { ErrorState, LoadingState } from "../../components/AsyncState.jsx";
import { formatDate } from "../../utils/format.js";
import "./PublicPages.css";

export default function PublicEventPage() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const query = useQuery({ queryKey: ["public-event", slug], queryFn: async () => (await api.get(`/public/events/${slug}`)).data.data });
  if (query.isPending) return <LoadingState label="Loading event page..." />;
  if (query.isError) return <div className="public-error"><ErrorState message="This event is unavailable or has not been published." onRetry={() => query.refetch()} /><Link to="/login" className="text-link">Organizer sign in</Link></div>;
  const { event, landing_page: landingPage, ticket_categories: categories, registration } = query.data;
  const register = () => navigate(`/event/${slug}/register`);

  return (
    <main className="public-page">
      <div className="public-page__top"><Link to="/" className="public-brand"><span className="brand-mark">E</span>EventFlow</Link><Link to="/login" className="public-organizer-link">Organizer sign in <ArrowRight size={15} /></Link></div>
      <LandingPageRenderer event={event} landingPage={landingPage} onRegister={registration.available ? register : undefined} />
      <section className="public-availability">
        <div className="public-availability__copy"><span className="eyebrow">Registration</span><h2>{registration.available ? "Your place is waiting" : "Registration unavailable"}</h2><p>{registration.available ? "Choose your free ticket and complete the form to reserve a spot." : "This event is not currently accepting registrations."}</p></div>
        <div className="public-availability__stats">
          <div><Users size={18} /><span><strong>{registration.total_remaining_seats}</strong> seats left</span></div>
          <div><Clock3 size={18} /><span><strong>{formatDate(registration.registration_end)}</strong> registration closes</span></div>
        </div>
        {registration.available && <Button onClick={register}>Register now <ArrowRight size={16} /></Button>}
      </section>
      {categories?.length > 0 && <section className="public-ticket-section"><div><span className="eyebrow">Ticket options</span><h2>Choose your ticket</h2></div><div className="public-ticket-grid">{categories.map((category) => <article className="public-ticket-card card" key={category.id}><div className="row-between"><h3>{category.name}</h3><StatusBadge status={category.remaining_seats > 0 ? "available" : "closed"} /></div><strong>Free</strong><p>{category.remaining_seats} of {category.capacity} seats available</p></article>)}</div></section>}
      <footer className="public-page__footer">Event information provided by the organizer.</footer>
    </main>
  );
}
