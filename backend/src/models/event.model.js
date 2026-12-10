import db from "../config/db.js";
import { randomUUID } from "crypto";

export const createEvent = async (data) => {
  const id = randomUUID();

  const query = `
        INSERT INTO events (
            id, organizer_id, name, description,
            category, slug, event_date,
            start_time, end_time, event_mode, location,
            capacity, registration_start, registration_end, status
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `;

  const values = [
    id,
    data.organizer_id,
    data.name,
    data.description,
    data.category,
    data.slug,
    data.event_date,
    data.start_time,
    data.end_time,
    data.event_mode,
    data.location,
    data.capacity,
    data.registration_start,
    data.registration_end,
    "draft",
  ];

  await db.execute(query, values);

  return id;
};

export const getEvents = async (organizerId) => {
  const query = `
        SELECT id, name, event_date, start_time,
               end_time, event_mode, location,
               capacity, status
        FROM events
        WHERE organizer_id = ?
        ORDER BY event_date DESC
    `;

  const [rows] = await db.execute(query, [organizerId]);

  return rows;
};

export const updateEvent = async (id, organizerId, data) => {
  const query = `
        UPDATE events SET
            name = ?,
            description = ?,
            category = ?,
            event_date = ?,
            start_time = ?,
            end_time = ?,
            event_mode = ?,
            location = ?,
            capacity = ?,
            registration_start = ?,
            registration_end = ?
        WHERE id = ? AND organizer_id = ?
    `;

  const values = [
    data.name,
    data.description ?? null,
    data.category ?? null,
    data.event_date,
    data.start_time,
    data.end_time,
    data.event_mode,
    data.location ?? null,
    data.capacity,
    data.registration_start,
    data.registration_end,
    id,
    organizerId,
  ];

  const [result] = await db.execute(query, values);

  return result;
};

export const deleteEvent = async (id, organizerId) => {
  const query = `
        DELETE FROM events
        WHERE id = ? AND organizer_id = ?
    `;

  const [result] = await db.execute(query, [id, organizerId]);

  return result;
};

// Get single event
export const getEventById = async (id, organizerId) => {
  const [rows] = await db.execute(
    `SELECT * FROM events
         WHERE id = ? AND organizer_id = ?`,
    [id, organizerId],
  );

  return rows[0];
};

// Publish / Unpublish event
export const updateEventStatus = async (id, organizerId, status) => {
  const [result] = await db.execute(
    `UPDATE events SET status = ?
         WHERE id = ? AND organizer_id = ?`,
    [status, id, organizerId],
  );

  return result;
};

// Close registration
export const closeRegistration = async (id, organizerId) => {
  const [result] = await db.execute(
    `UPDATE events
         SET registration_end = LEAST(registration_end, NOW())
         WHERE id = ? AND organizer_id = ?`,
    [id, organizerId],
  );

  return result;
};

// Get public event by slug
export const getEventBySlug = async (slug) => {
  const [rows] = await db.execute(
    `SELECT * FROM events
         WHERE slug = ? AND status = 'published'`,
    [slug],
  );

  return rows[0];
};

export default { createEvent };
