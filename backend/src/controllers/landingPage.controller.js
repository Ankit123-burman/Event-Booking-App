import * as LandingPage from "../models/landingPage.model.js";
import { randomUUID } from "crypto";

const uuidPattern =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

const sectionTypes = new Set([
  "about",
  "schedule",
  "speakers",
  "sponsors",
  "venue",
  "faqs",
  "contact",
]);

const isObject = (value) =>
  value !== null && typeof value === "object" && !Array.isArray(value);

const validatePage = (body) => {
  for (const [field, maxLength] of [
    ["title", 255],
    ["description", 65535],
    ["banner_url", 500],
    ["slug", 255],
  ]) {
    if (
      body[field] != null &&
      (typeof body[field] !== "string" || body[field].length > maxLength)
    ) {
      return {
        error: `${field} must be a string of at most ${maxLength} characters or null`,
      };
    }
  }
  if (body.theme_config != null && !isObject(body.theme_config)) {
    return { error: "theme_config must be a JSON object" };
  }
  if (body.sections != null && !Array.isArray(body.sections)) {
    return { error: "sections must be an array" };
  }
  const rawSections = body.sections ?? [];
  const sections = [];
  const ids = new Set();
  for (const section of rawSections) {
    const normalized = normalizeSection(section);
    if (normalized.error) return normalized;
    if (ids.has(normalized.value.id))
      return { error: "Section ids must be unique" };
    ids.add(normalized.value.id);
    sections.push({ ...normalized.value, order: sections.length });
  }
  return {
    value: {
      title: body.title ?? null,
      description: body.description ?? null,
      banner_url: body.banner_url ?? null,
      slug: body.slug ?? null,
      theme_config: body.theme_config ?? {},
      sections,
    },
  };
};

const normalizeSection = (section) => {
  if (!isObject(section)) return { error: "Each section must be an object" };
  const type =
    typeof section.type === "string" ? section.type.toLowerCase() : "";
  if (!sectionTypes.has(type)) {
    return {
      error: `Section type must be one of: ${[...sectionTypes].join(", ")}`,
    };
  }
  if (
    section.title != null &&
    (typeof section.title !== "string" || section.title.length > 255)
  ) {
    return {
      error: "Section title must be a string of at most 255 characters or null",
    };
  }
  if (section.content != null && !isObject(section.content)) {
    return { error: "Section content must be a JSON object" };
  }
  if (section.enabled != null && typeof section.enabled !== "boolean") {
    return { error: "Section enabled must be a boolean" };
  }
  const id = section.id ?? randomUUID();
  if (typeof id !== "string" || id.length > 64) {
    return { error: "Section id must be a string of at most 64 characters" };
  }
  return {
    value: {
      id,
      type,
      title: section.title ?? null,
      content: section.content ?? {},
      enabled: section.enabled ?? true,
    },
  };
};

const errorResponse = (res, error, status = 400) =>
  res.status(status).json({ success: false, message: error });

const reportError = (operation, error) => {
  console.error(`${operation} failed:`, error?.code || "UNKNOWN_ERROR");
};

const validEventId = (id) => uuidPattern.test(id);

export const getLandingPage = async (req, res) => {
  try {
    if (!validEventId(req.params.eventId))
      return errorResponse(res, "Invalid event id");
    const page = await LandingPage.getLandingPage(
      req.params.eventId,
      req.user.id,
    );
    if (!page) return errorResponse(res, "Landing page not found", 404);
    return res.status(200).json({ success: true, data: page });
  } catch (error) {
    reportError("Get landing page", error);
    return errorResponse(res, "Internal server error", 500);
  }
};

export const createLandingPage = async (req, res) => {
  try {
    if (!validEventId(req.params.eventId))
      return errorResponse(res, "Invalid event id");
    const validation = validatePage(req.body ?? {});
    if (validation.error) return errorResponse(res, validation.error);
    const id = await LandingPage.createLandingPage(
      req.params.eventId,
      req.user.id,
      validation.value,
    );
    if (!id) return errorResponse(res, "Event not found", 404);
    return res.status(201).json({
      success: true,
      data: {
        id,
        event_id: req.params.eventId,
        sections: validation.value.sections,
      },
    });
  } catch (error) {
    reportError("Create landing page", error);
    if (error?.code === "ER_DUP_ENTRY") {
      return errorResponse(
        res,
        "A landing page already exists for this event",
        409,
      );
    }
    return errorResponse(res, "Internal server error", 500);
  }
};

export const updateLandingPage = async (req, res) => {
  try {
    if (!validEventId(req.params.eventId))
      return errorResponse(res, "Invalid event id");
    const validation = validatePage(req.body ?? {});
    if (validation.error) return errorResponse(res, validation.error);
    const result = await LandingPage.updateLandingPage(
      req.params.eventId,
      req.user.id,
      validation.value,
    );
    if (result.affectedRows === 0) {
      const existing = await LandingPage.getLandingPage(
        req.params.eventId,
        req.user.id,
      );
      if (!existing) return errorResponse(res, "Landing page not found", 404);
    }
    return res
      .status(200)
      .json({ success: true, message: "Landing page updated" });
  } catch (error) {
    reportError("Update landing page", error);
    if (error?.code === "ER_DUP_ENTRY")
      return errorResponse(res, "Landing page slug already exists", 409);
    return errorResponse(res, "Internal server error", 500);
  }
};

export const setLandingPagePublished = async (req, res) => {
  try {
    if (!validEventId(req.params.eventId))
      return errorResponse(res, "Invalid event id");
    if (typeof req.body?.published !== "boolean") {
      return errorResponse(res, "published must be a boolean");
    }
    const result = await LandingPage.setLandingPagePublished(
      req.params.eventId,
      req.user.id,
      req.body.published,
    );
    if (result.affectedRows === 0) {
      const existing = await LandingPage.getLandingPage(
        req.params.eventId,
        req.user.id,
      );
      if (!existing) return errorResponse(res, "Landing page not found", 404);
    }
    return res.status(200).json({
      success: true,
      message: req.body.published
        ? "Landing page published"
        : "Landing page unpublished",
    });
  } catch (error) {
    reportError("Set landing page publication", error);
    return errorResponse(res, "Internal server error", 500);
  }
};

export const addLandingSection = async (req, res) => {
  try {
    if (!validEventId(req.params.eventId))
      return errorResponse(res, "Invalid event id");
    const normalized = normalizeSection(req.body ?? {});
    if (normalized.error) return errorResponse(res, normalized.error);
    const result = await LandingPage.mutateLandingSections(
      req.params.eventId,
      req.user.id,
      (sections) => {
        if (!Array.isArray(sections)) return { kind: "invalid" };
        if (sections.some((section) => section.id === normalized.value.id)) {
          return { kind: "duplicate" };
        }
        const next = [
          ...sections,
          { ...normalized.value, order: sections.length },
        ];
        return { kind: "updated", sections: next };
      },
    );
    if (result.kind === "not_found")
      return errorResponse(res, "Landing page not found", 404);
    if (result.kind === "duplicate")
      return errorResponse(res, "Section id already exists", 409);
    if (result.kind !== "updated")
      return errorResponse(res, "Stored sections are invalid", 500);
    return res.status(201).json({ success: true, data: result.sections });
  } catch (error) {
    reportError("Add landing section", error);
    return errorResponse(res, "Internal server error", 500);
  }
};

export const removeLandingSection = async (req, res) => {
  try {
    const { eventId, sectionId } = req.params;
    if (!validEventId(eventId)) return errorResponse(res, "Invalid event id");
    const result = await LandingPage.mutateLandingSections(
      eventId,
      req.user.id,
      (sections) => {
        if (!Array.isArray(sections)) return { kind: "invalid" };
        const next = sections.filter((section) => section.id !== sectionId);
        if (next.length === sections.length)
          return { kind: "section_not_found" };
        return {
          kind: "updated",
          sections: next.map((section, order) => ({ ...section, order })),
        };
      },
    );
    if (result.kind === "not_found")
      return errorResponse(res, "Landing page not found", 404);
    if (result.kind === "section_not_found")
      return errorResponse(res, "Section not found", 404);
    if (result.kind !== "updated")
      return errorResponse(res, "Stored sections are invalid", 500);
    return res.status(200).json({ success: true, data: result.sections });
  } catch (error) {
    reportError("Remove landing section", error);
    return errorResponse(res, "Internal server error", 500);
  }
};

export const reorderLandingSections = async (req, res) => {
  try {
    const { eventId } = req.params;
    const { sectionIds } = req.body ?? {};
    if (!validEventId(eventId)) return errorResponse(res, "Invalid event id");
    if (
      !Array.isArray(sectionIds) ||
      sectionIds.some((id) => typeof id !== "string") ||
      new Set(sectionIds).size !== sectionIds.length
    ) {
      return errorResponse(
        res,
        "sectionIds must be an array of unique section ids",
      );
    }
    const result = await LandingPage.mutateLandingSections(
      eventId,
      req.user.id,
      (sections) => {
        if (!Array.isArray(sections)) return { kind: "invalid" };
        if (
          sectionIds.length !== sections.length ||
          sections.some((section) => !sectionIds.includes(section.id))
        ) {
          return { kind: "invalid_order" };
        }
        const byId = new Map(sections.map((section) => [section.id, section]));
        return {
          kind: "updated",
          sections: sectionIds.map((id, order) => ({ ...byId.get(id), order })),
        };
      },
    );
    if (result.kind === "not_found")
      return errorResponse(res, "Landing page not found", 404);
    if (result.kind === "invalid_order")
      return errorResponse(
        res,
        "sectionIds must include every section exactly once",
      );
    if (result.kind !== "updated")
      return errorResponse(res, "Stored sections are invalid", 500);
    return res.status(200).json({ success: true, data: result.sections });
  } catch (error) {
    reportError("Reorder landing sections", error);
    return errorResponse(res, "Internal server error", 500);
  }
};

export const previewLandingPage = async (req, res) => getLandingPage(req, res);
