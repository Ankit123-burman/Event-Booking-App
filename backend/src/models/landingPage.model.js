import db from "../config/db.js";
import { randomUUID } from "crypto";

const decodeJson = (value, fallback) => {
  if (value == null) return fallback;
  if (typeof value !== "string") return value;
  try {
    return JSON.parse(value);
  } catch {
    throw new Error("Stored landing page JSON is invalid");
  }
};

const serializeJson = (value) => JSON.stringify(value);

export const getLandingPage = async (eventId, organizerId) => {
  const [rows] = await db.execute(
    `SELECT lp.id, lp.event_id, lp.title, lp.description, lp.banner_url,
                lp.slug, lp.theme_config, lp.sections, lp.is_published,
                lp.created_at, lp.updated_at
         FROM landing_pages lp
         JOIN events e ON e.id = lp.event_id
         WHERE lp.event_id = ? AND e.organizer_id = ?`,
    [eventId, organizerId],
  );
  if (!rows[0]) return null;
  return {
    ...rows[0],
    theme_config: decodeJson(rows[0].theme_config, {}),
    sections: decodeJson(rows[0].sections, []),
  };
};

export const getPublicLandingPage = async (eventId) => {
  const [rows] = await db.execute(
    `SELECT title, description, banner_url, slug, theme_config, sections
         FROM landing_pages
         WHERE event_id = ? AND is_published = 1`,
    [eventId],
  );
  if (!rows[0]) return null;
  return {
    ...rows[0],
    theme_config: decodeJson(rows[0].theme_config, {}),
    sections: decodeJson(rows[0].sections, []),
  };
};

export const createLandingPage = async (eventId, organizerId, page) => {
  const id = randomUUID();
  const [result] = await db.execute(
    `INSERT INTO landing_pages
            (id, event_id, title, description, banner_url, slug, theme_config, sections)
         SELECT ?, e.id, ?, ?, ?, ?, ?, ?
         FROM events e
         WHERE e.id = ? AND e.organizer_id = ?`,
    [
      id,
      page.title,
      page.description,
      page.banner_url,
      page.slug,
      serializeJson(page.theme_config),
      serializeJson(page.sections),
      eventId,
      organizerId,
    ],
  );
  return result.affectedRows === 1 ? id : null;
};

export const updateLandingPage = async (eventId, organizerId, page) => {
  const [result] = await db.execute(
    `UPDATE landing_pages lp
         JOIN events e ON e.id = lp.event_id
         SET lp.title = ?, lp.description = ?, lp.banner_url = ?, lp.slug = ?,
             lp.theme_config = ?, lp.sections = ?
         WHERE lp.event_id = ? AND e.organizer_id = ?`,
    [
      page.title,
      page.description,
      page.banner_url,
      page.slug,
      serializeJson(page.theme_config),
      serializeJson(page.sections),
      eventId,
      organizerId,
    ],
  );
  return result;
};

export const setLandingPagePublished = async (
  eventId,
  organizerId,
  published,
) => {
  const [result] = await db.execute(
    `UPDATE landing_pages lp
         JOIN events e ON e.id = lp.event_id
         SET lp.is_published = ?
         WHERE lp.event_id = ? AND e.organizer_id = ?`,
    [published ? 1 : 0, eventId, organizerId],
  );
  return result;
};

export const mutateLandingSections = async (eventId, organizerId, mutate) => {
  const connection = await db.getConnection();
  try {
    await connection.beginTransaction();
    const [rows] = await connection.execute(
      `SELECT lp.sections
             FROM landing_pages lp
             JOIN events e ON e.id = lp.event_id
             WHERE lp.event_id = ? AND e.organizer_id = ?
             FOR UPDATE`,
      [eventId, organizerId],
    );
    if (!rows[0]) {
      await connection.rollback();
      return { kind: "not_found" };
    }
    const sections = decodeJson(rows[0].sections, []);
    const outcome = mutate(sections);
    if (outcome.kind !== "updated") {
      await connection.rollback();
      return outcome;
    }
    await connection.execute(
      `UPDATE landing_pages SET sections = ? WHERE event_id = ?`,
      [serializeJson(outcome.sections), eventId],
    );
    await connection.commit();
    return { kind: "updated", sections: outcome.sections };
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
};
