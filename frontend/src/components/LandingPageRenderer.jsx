import { CalendarDays, MapPin, Mic2, Users } from "lucide-react";
import { formatDate, formatTime } from "../utils/format.js";
import "./LandingPageRenderer.css";

const sectionMeta = {
  about: { icon: CalendarDays, label: "About" },
  schedule: { icon: CalendarDays, label: "Schedule" },
  speakers: { icon: Mic2, label: "Speakers" },
  sponsors: { icon: Users, label: "Sponsors" },
  venue: { icon: MapPin, label: "Venue" },
  faqs: { icon: CalendarDays, label: "FAQs" },
  contact: { icon: Users, label: "Contact" },
};

export default function LandingPageRenderer({ event, landingPage, onRegister, preview = false }) {
  const theme = landingPage?.theme_config || {};
  const sections = [...(landingPage?.sections || [])].filter((section) => section.enabled !== false).sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
  const banner = landingPage?.banner_url || event?.banner_url;
  const style = {
    "--landing-primary": theme.primaryColor || "#4f46e5",
    "--landing-background": theme.backgroundColor || "#ffffff",
    "--landing-font": theme.fontFamily || "Inter, sans-serif",
  };

  return (
    <div className="landing-renderer" style={style}>
      <header className="landing-hero" style={banner ? { backgroundImage: `linear-gradient(90deg, rgb(15 23 42 / 82%), rgb(15 23 42 / 30%)), url("${banner}")` } : undefined}>
        <div className="landing-hero__content">
          <span className="landing-hero__eyebrow">{event?.category || "Event"}</span>
          <h1>{landingPage?.title || event?.name || "Your event"}</h1>
          <p>{landingPage?.description || event?.description || "An event to connect, learn and share."}</p>
          <div className="landing-hero__meta">
            {event?.event_date && <span><CalendarDays size={16} />{formatDate(event.event_date)}{event.start_time ? ` · ${formatTime(event.start_time)}` : ""}</span>}
            {event?.location && <span><MapPin size={16} />{event.location}</span>}
          </div>
          {onRegister && <button className="landing-hero__button" onClick={onRegister}>Register now</button>}
        </div>
      </header>
      {event && (
        <section className="landing-facts">
          <div><span>Date</span><strong>{formatDate(event.event_date)}</strong></div>
          <div><span>Format</span><strong>{event.event_mode === "online" ? "Online" : "In person"}</strong></div>
          {event.location && <div><span>Location</span><strong>{event.location}</strong></div>}
          {event.capacity && <div><span>Capacity</span><strong>{event.capacity} attendees</strong></div>}
        </section>
      )}
      <main className="landing-sections">
        {sections.length ? sections.map((section) => {
          const meta = sectionMeta[section.type] || sectionMeta.about;
          const Icon = meta.icon;
          return (
            <section className="landing-section" key={section.id}>
              <div className="landing-section__heading"><span><Icon size={18} /></span><div><span className="eyebrow">{meta.label}</span><h2>{section.title || meta.label}</h2></div></div>
              {section.content?.image_url && <img className="landing-section__image" src={section.content.image_url} alt="" />}
              {section.content?.body && <p>{section.content.body}</p>}
              {Array.isArray(section.content?.items) && <ul>{section.content.items.map((item, index) => <li key={`${section.id}-${index}`}>{typeof item === "string" ? item : item.label || JSON.stringify(item)}</li>)}</ul>}
            </section>
          );
        }) : !preview ? <p className="landing-sections__empty">Event details will be added soon.</p> : null}
      </main>
      {!preview && onRegister && <footer className="landing-footer"><p>Ready to join us?</p><button className="landing-hero__button" onClick={onRegister}>Reserve your free spot</button></footer>}
    </div>
  );
}
