import db from "../config/db.js";
import { randomUUID } from "crypto";

const decodeFields = (value) => {
  if (Array.isArray(value)) return value;
  if (typeof value !== "string") return [];
  try {
    const parsed = JSON.parse(value);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    throw new Error("Stored registration form JSON is invalid");
  }
};

export const getRegistrationForm = async (eventId, organizerId) => {
  const [rows] = await db.execute(
    `SELECT rf.id, rf.event_id, rf.title, rf.description, rf.fields,
                rf.created_at, rf.updated_at
         FROM registration_forms rf
         JOIN events e ON e.id = rf.event_id
         WHERE rf.event_id = ? AND e.organizer_id = ?`,
    [eventId, organizerId],
  );
  if (!rows[0]) return null;
  return { ...rows[0], fields: decodeFields(rows[0].fields) };
};

export const getPublicRegistrationForm = async (eventId) => {
  const [rows] = await db.execute(
    `SELECT title, description, fields
         FROM registration_forms WHERE event_id = ?`,
    [eventId],
  );
  if (!rows[0]) return null;
  return { ...rows[0], fields: decodeFields(rows[0].fields) };
};

export const createRegistrationForm = async (eventId, organizerId, form) => {
  const id = randomUUID();
  const [result] = await db.execute(
    `INSERT INTO registration_forms (id, event_id, title, description, fields)
         SELECT ?, e.id, ?, ?, ?
         FROM events e
         WHERE e.id = ? AND e.organizer_id = ?`,
    [
      id,
      form.title,
      form.description,
      JSON.stringify(form.fields),
      eventId,
      organizerId,
    ],
  );
  return result.affectedRows === 1 ? id : null;
};

export const updateRegistrationForm = async (eventId, organizerId, form) => {
  const [result] = await db.execute(
    `UPDATE registration_forms rf
         JOIN events e ON e.id = rf.event_id
         SET rf.title = ?, rf.description = ?, rf.fields = ?
         WHERE rf.event_id = ? AND e.organizer_id = ?`,
    [
      form.title,
      form.description,
      JSON.stringify(form.fields),
      eventId,
      organizerId,
    ],
  );
  return result;
};

export const mutateRegistrationFields = async (
  eventId,
  organizerId,
  mutate,
) => {
  const connection = await db.getConnection();
  try {
    await connection.beginTransaction();
    const [rows] = await connection.execute(
      `SELECT rf.fields
             FROM registration_forms rf
             JOIN events e ON e.id = rf.event_id
             WHERE rf.event_id = ? AND e.organizer_id = ?
             FOR UPDATE`,
      [eventId, organizerId],
    );
    if (!rows[0]) {
      await connection.rollback();
      return { kind: "not_found" };
    }
    const fields = decodeFields(rows[0].fields);
    const outcome = mutate(fields);
    if (outcome.kind !== "updated") {
      await connection.rollback();
      return outcome;
    }
    await connection.execute(
      "UPDATE registration_forms SET fields = ? WHERE event_id = ?",
      [JSON.stringify(outcome.fields), eventId],
    );
    await connection.commit();
    return { kind: "updated", fields: outcome.fields };
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
};
