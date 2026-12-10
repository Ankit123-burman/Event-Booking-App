import db from "../config/db.js";
import { randomUUID } from "crypto";
import { validateRegistrationSubmission } from "../validators/registration.validator.js";

const decodeFormFields = (value) => {
  if (Array.isArray(value)) return value;
  if (typeof value !== "string") return [];
  try {
    const parsed = JSON.parse(value);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    throw new Error("Stored registration form JSON is invalid");
  }
};

const decodeBooking = (row) => {
  if (!row) return null;
  let formData = row.form_data;
  if (typeof formData === "string") {
    try {
      formData = JSON.parse(formData);
    } catch {
      throw new Error("Stored booking JSON is invalid");
    }
  }
  return { ...row, form_data: formData };
};

export const createRegistration = async ({ slug, categoryId, body }) => {
  const connection = await db.getConnection();
  try {
    await connection.beginTransaction();
    const [events] = await connection.execute(
      `SELECT id, name, slug, status, capacity, registration_start,
                    registration_end, registration_closed,
                    (NOW() BETWEEN registration_start AND registration_end) AS registration_window_open
             FROM events WHERE slug = ? FOR UPDATE`,
      [slug],
    );
    const event = events[0];
    if (!event) {
      await connection.rollback();
      return { kind: "not_found" };
    }
    if (event.status !== "published") {
      await connection.rollback();
      return { kind: "unpublished" };
    }
    if (event.registration_closed) {
      await connection.rollback();
      return { kind: "closed" };
    }
    if (!event.registration_window_open) {
      await connection.rollback();
      return { kind: "outside_window" };
    }

    const [categories] = await connection.execute(
      `SELECT id, name, capacity FROM ticket_categories
             WHERE id = ? AND event_id = ? FOR UPDATE`,
      [categoryId, event.id],
    );
    const category = categories[0];
    if (!category) {
      await connection.rollback();
      return { kind: "category_not_found" };
    }

    const [forms] = await connection.execute(
      "SELECT fields FROM registration_forms WHERE event_id = ? FOR UPDATE",
      [event.id],
    );
    if (!forms[0]) {
      await connection.rollback();
      return { kind: "form_not_found" };
    }
    const validated = validateRegistrationSubmission(
      decodeFormFields(forms[0].fields),
      body,
    );
    if (validated.error) {
      await connection.rollback();
      return {
        kind: "invalid_answers",
        error: validated.error,
        field: validated.field,
        unknownFields: validated.unknownFields,
      };
    }

    const [counts] = await connection.execute(
      `SELECT COUNT(*) AS total,
                    SUM(ticket_category_id = ?) AS category_total
             FROM bookings WHERE event_id = ?`,
      [categoryId, event.id],
    );
    const totalRegistrations = Number(counts[0].total);
    const categoryRegistrations = Number(counts[0].category_total ?? 0);
    if (totalRegistrations >= event.capacity) {
      await connection.rollback();
      return { kind: "event_full" };
    }
    if (categoryRegistrations >= category.capacity) {
      await connection.rollback();
      return { kind: "category_full" };
    }

    const id = randomUUID();
    const formData = JSON.stringify(validated.value);
    await connection.execute(
      `INSERT INTO bookings (id, event_id, ticket_category_id, form_data)
             VALUES (?, ?, ?, ?)`,
      [id, event.id, category.id, formData],
    );
    const [[savedBooking]] = await connection.execute(
      "SELECT created_at FROM bookings WHERE id = ?",
      [id],
    );
    await connection.commit();
    return {
      kind: "created",
      booking: {
        id,
        event_id: event.id,
        event_name: event.name,
        event_slug: event.slug,
        ticket_category_id: category.id,
        ticket_category_name: category.name,
        participant: validated.value.participant,
        created_at: savedBooking.created_at,
      },
    };
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
};

const buildParticipantFilter = ({
  eventId,
  organizerId,
  search,
  categoryId,
  from,
  to,
}) => {
  const conditions = ["e.id = ?", "e.organizer_id = ?"];
  const values = [eventId, organizerId];
  if (categoryId) {
    conditions.push("b.ticket_category_id = ?");
    values.push(categoryId);
  }
  if (from) {
    conditions.push("b.created_at >= ?");
    values.push(`${from} 00:00:00`);
  }
  if (to) {
    conditions.push("b.created_at < DATE_ADD(?, INTERVAL 1 DAY)");
    values.push(to);
  }
  if (search) {
    conditions.push(`(
            JSON_UNQUOTE(JSON_EXTRACT(b.form_data, '$.participant.name')) LIKE ?
            OR JSON_UNQUOTE(JSON_EXTRACT(b.form_data, '$.participant.email')) LIKE ?
            OR JSON_UNQUOTE(JSON_EXTRACT(b.form_data, '$.participant.phone')) LIKE ?
        )`);
    const term = `%${search}%`;
    values.push(term, term, term);
  }
  return { where: conditions.join(" AND "), values };
};

const participantSelect = `
    SELECT b.id, b.event_id, b.ticket_category_id, b.form_data, b.created_at,
           tc.name AS ticket_category_name
    FROM bookings b
    JOIN events e ON e.id = b.event_id
    JOIN ticket_categories tc ON tc.id = b.ticket_category_id
`;

export const getParticipants = async (filters) => {
  const filter = buildParticipantFilter(filters);
  const [countRows] = await db.execute(
    `SELECT COUNT(*) AS total
         FROM bookings b
         JOIN events e ON e.id = b.event_id
         WHERE ${filter.where}`,
    filter.values,
  );
  const [rows] = await db.execute(
    `${participantSelect}
         WHERE ${filter.where}
         ORDER BY b.created_at DESC
         LIMIT ? OFFSET ?`,
    [...filter.values, filters.limit, filters.offset],
  );
  return { total: Number(countRows[0].total), data: rows.map(decodeBooking) };
};

export const getParticipant = async (eventId, organizerId, bookingId) => {
  const [rows] = await db.execute(
    `${participantSelect}
         WHERE e.id = ? AND e.organizer_id = ? AND b.id = ?
         LIMIT 1`,
    [eventId, organizerId, bookingId],
  );
  return decodeBooking(rows[0]);
};

export const getParticipantsForExport = async (filters) => {
  const filter = buildParticipantFilter(filters);
  const [rows] = await db.execute(
    `${participantSelect}
         WHERE ${filter.where}
         ORDER BY b.created_at DESC`,
    filter.values,
  );
  return rows.map(decodeBooking);
};
