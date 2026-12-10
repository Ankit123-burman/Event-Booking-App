import db from "../config/db.js";
import { randomUUID } from "crypto";

export const getTicketCategories = async (eventId, organizerId) => {
  const [events] = await db.execute(
    "SELECT id FROM events WHERE id = ? AND organizer_id = ?",
    [eventId, organizerId],
  );
  if (!events[0]) return null;
  const [rows] = await db.execute(
    `SELECT tc.id, tc.event_id, tc.name, tc.capacity, tc.created_at,
                COUNT(b.id) AS registered,
                GREATEST(tc.capacity - COUNT(b.id), 0) AS remaining_seats
         FROM ticket_categories tc
         LEFT JOIN bookings b ON b.ticket_category_id = tc.id
         WHERE tc.event_id = ?
         GROUP BY tc.id
         ORDER BY tc.created_at, tc.name`,
    [eventId],
  );
  return rows;
};

const lockOwnedEvent = async (connection, eventId, organizerId) => {
  const [rows] = await connection.execute(
    `SELECT id, capacity FROM events
         WHERE id = ? AND organizer_id = ?
         FOR UPDATE`,
    [eventId, organizerId],
  );
  return rows[0] ?? null;
};

const lockCategory = async (connection, eventId, categoryId) => {
  const [rows] = await connection.execute(
    `SELECT id, name, capacity FROM ticket_categories
         WHERE id = ? AND event_id = ?
         FOR UPDATE`,
    [categoryId, eventId],
  );
  return rows[0] ?? null;
};

const sumCapacity = async (connection, eventId) => {
  const [rows] = await connection.execute(
    `SELECT COALESCE(SUM(capacity), 0) AS total
         FROM ticket_categories WHERE event_id = ?`,
    [eventId],
  );
  return Number(rows[0].total);
};

const countBookings = async (connection, categoryId) => {
  const [rows] = await connection.execute(
    "SELECT COUNT(*) AS total FROM bookings WHERE ticket_category_id = ?",
    [categoryId],
  );
  return Number(rows[0].total);
};

export const createTicketCategory = async (eventId, organizerId, data) => {
  const connection = await db.getConnection();
  try {
    await connection.beginTransaction();
    const event = await lockOwnedEvent(connection, eventId, organizerId);
    if (!event) {
      await connection.rollback();
      return { kind: "not_found" };
    }
    const total = await sumCapacity(connection, eventId);
    if (total + data.capacity > event.capacity) {
      await connection.rollback();
      return { kind: "event_capacity_exceeded" };
    }
    const id = randomUUID();
    await connection.execute(
      `INSERT INTO ticket_categories (id, event_id, name, capacity)
             VALUES (?, ?, ?, ?)`,
      [id, eventId, data.name, data.capacity],
    );
    await connection.commit();
    return { kind: "created", id };
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
};

export const updateTicketCategory = async (
  eventId,
  organizerId,
  categoryId,
  data,
) => {
  const connection = await db.getConnection();
  try {
    await connection.beginTransaction();
    const event = await lockOwnedEvent(connection, eventId, organizerId);
    if (!event) {
      await connection.rollback();
      return { kind: "not_found" };
    }
    const category = await lockCategory(connection, eventId, categoryId);
    if (!category) {
      await connection.rollback();
      return { kind: "not_found" };
    }
    const registered = await countBookings(connection, categoryId);
    if (data.capacity < registered) {
      await connection.rollback();
      return { kind: "below_registered" };
    }
    const total =
      (await sumCapacity(connection, eventId)) -
      category.capacity +
      data.capacity;
    if (total > event.capacity) {
      await connection.rollback();
      return { kind: "event_capacity_exceeded" };
    }
    await connection.execute(
      `UPDATE ticket_categories SET name = ?, capacity = ?
             WHERE id = ? AND event_id = ?`,
      [data.name, data.capacity, categoryId, eventId],
    );
    await connection.commit();
    return { kind: "updated" };
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
};

export const deleteTicketCategory = async (
  eventId,
  organizerId,
  categoryId,
) => {
  const connection = await db.getConnection();
  try {
    await connection.beginTransaction();
    const event = await lockOwnedEvent(connection, eventId, organizerId);
    if (!event) {
      await connection.rollback();
      return { kind: "not_found" };
    }
    const category = await lockCategory(connection, eventId, categoryId);
    if (!category) {
      await connection.rollback();
      return { kind: "not_found" };
    }
    if ((await countBookings(connection, categoryId)) > 0) {
      await connection.rollback();
      return { kind: "has_registrations" };
    }
    await connection.execute(
      "DELETE FROM ticket_categories WHERE id = ? AND event_id = ?",
      [categoryId, eventId],
    );
    await connection.commit();
    return { kind: "deleted" };
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
};
