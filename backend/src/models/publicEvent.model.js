import db from "../config/db.js";

const decodeJson = (value, fallback) => {
  if (value == null) return fallback;
  if (typeof value !== "string") return value;
  try {
    return JSON.parse(value);
  } catch {
    throw new Error("Stored public configuration JSON is invalid");
  }
};

export const getPublicEvent = async (slug) => {
  const [events] = await db.execute(
    `SELECT id, name, description, category, slug, event_date, start_time,
                end_time, event_mode, location, contact_email, contact_phone,
                banner_url, logo_url, capacity, registration_start, registration_end,
                registration_closed,
                (NOW() BETWEEN registration_start AND registration_end) AS registration_window_open
         FROM events
         WHERE slug = ? AND status = 'published'`,
    [slug],
  );
  const event = events[0];
  if (!event) return null;

  const [landingRows] = await db.execute(
    `SELECT title, description, banner_url, slug, theme_config, sections
         FROM landing_pages
         WHERE event_id = ? AND is_published = 1`,
    [event.id],
  );
  const landingPage = landingRows[0]
    ? {
        ...landingRows[0],
        theme_config: decodeJson(landingRows[0].theme_config, {}),
        sections: decodeJson(landingRows[0].sections, []),
      }
    : null;

  const [formRows] = await db.execute(
    `SELECT title, description, fields
         FROM registration_forms WHERE event_id = ?`,
    [event.id],
  );
  const registrationForm = formRows[0]
    ? { ...formRows[0], fields: decodeJson(formRows[0].fields, []) }
    : null;

  const [categoryRows] = await db.execute(
    `SELECT tc.id, tc.name, tc.capacity,
                COUNT(b.id) AS registered,
                GREATEST(tc.capacity - COUNT(b.id), 0) AS remaining_seats
         FROM ticket_categories tc
         LEFT JOIN bookings b ON b.ticket_category_id = tc.id
         WHERE tc.event_id = ?
         GROUP BY tc.id
         ORDER BY tc.created_at, tc.name`,
    [event.id],
  );
  const [registrationRows] = await db.execute(
    "SELECT COUNT(*) AS total FROM bookings WHERE event_id = ?",
    [event.id],
  );

  const totalRegistrations = Number(registrationRows[0].total);
  const remainingEventSeats = Math.max(
    Number(event.capacity) - totalRegistrations,
    0,
  );
  const registrationAvailable =
    !event.registration_closed &&
    Boolean(event.registration_window_open) &&
    remainingEventSeats > 0 &&
    categoryRows.some((category) => Number(category.remaining_seats) > 0) &&
    registrationForm !== null;

  return {
    event,
    landing_page: landingPage,
    registration_form: registrationForm,
    ticket_categories: categoryRows.map((category) => {
      const remainingSeats = Number(category.remaining_seats);
      return {
        ...category,
        registered: Number(category.registered),
        remaining_seats: remainingSeats,
        registration_available: registrationAvailable && remainingSeats > 0,
      };
    }),
    registration: {
      available: registrationAvailable,
      registration_start: event.registration_start,
      registration_end: event.registration_end,
      registration_closed: Boolean(event.registration_closed),
      total_remaining_seats: remainingEventSeats,
    },
  };
};
