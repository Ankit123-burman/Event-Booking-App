import db from "../config/db.js";

export const getOrganizationDashboard = async (organizerId) => {
  const [summaryRows] = await db.execute(
    `SELECT
            COUNT(*) AS total_events,
            COALESCE(SUM(status = 'published'), 0) AS total_active_events,
            COALESCE(SUM(event_date >= CURDATE() AND status = 'published'), 0) AS upcoming_events,
            COALESCE(SUM(event_date < CURDATE()), 0) AS past_events
         FROM events WHERE organizer_id = ?`,
    [organizerId],
  );
  const [registrationRows] = await db.execute(
    `SELECT COUNT(*) AS total_registrations
         FROM bookings b
         JOIN events e ON e.id = b.event_id
         WHERE e.organizer_id = ?`,
    [organizerId],
  );
  const [recentRegistrations] = await db.execute(
    `SELECT b.id AS registration_id, b.event_id, e.name AS event_name,
                tc.name AS ticket_category,
                JSON_UNQUOTE(JSON_EXTRACT(b.form_data, '$.participant.name')) AS participant_name,
                JSON_UNQUOTE(JSON_EXTRACT(b.form_data, '$.participant.email')) AS participant_email,
                b.created_at
         FROM bookings b
         JOIN events e ON e.id = b.event_id
         JOIN ticket_categories tc ON tc.id = b.ticket_category_id
         WHERE e.organizer_id = ?
         ORDER BY b.created_at DESC
         LIMIT 10`,
    [organizerId],
  );
  return {
    ...summaryRows[0],
    total_registrations: Number(registrationRows[0].total_registrations),
    recent_registrations: recentRegistrations,
  };
};

export const getEventDashboard = async (eventId, organizerId) => {
  const [events] = await db.execute(
    `SELECT id, name, capacity
         FROM events WHERE id = ? AND organizer_id = ?`,
    [eventId, organizerId],
  );
  if (!events[0]) return null;
  const [countRows] = await db.execute(
    "SELECT COUNT(*) AS total FROM bookings WHERE event_id = ?",
    [eventId],
  );
  const [categoryRows] = await db.execute(
    `SELECT tc.id, tc.name, tc.capacity,
                COUNT(b.id) AS registrations,
                GREATEST(tc.capacity - COUNT(b.id), 0) AS remaining_seats
         FROM ticket_categories tc
         LEFT JOIN bookings b ON b.ticket_category_id = tc.id
         WHERE tc.event_id = ?
         GROUP BY tc.id
         ORDER BY tc.name`,
    [eventId],
  );
  const totalRegistrations = Number(countRows[0].total);
  return {
    event: events[0],
    total_registrations: totalRegistrations,
    remaining_seats: Math.max(
      Number(events[0].capacity) - totalRegistrations,
      0,
    ),
    registrations_per_category: categoryRows.map((row) => ({
      ...row,
      registrations: Number(row.registrations),
      remaining_seats: Number(row.remaining_seats),
    })),
  };
};
