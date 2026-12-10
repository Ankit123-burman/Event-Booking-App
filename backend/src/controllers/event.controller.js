import * as Event from "../models/event.model.js";
import { randomUUID } from "crypto";

export const createEvent = async (req, res) => {
  try {
    if (req.user?.role !== "organizer" || !req.user?.id) {
      return res.status(403).json({
        message: "Only organizers can create events",
      });
    }

    const {
      name,
      description,
      category,
      event_date,
      start_time,
      end_time,
      registration_start,
      registration_end,
      event_mode,
      location,
      capacity,
    } = req.body ?? {};

    const missingFields = [];
    if (typeof name !== "string" || !name.trim()) {
      missingFields.push("name");
    }
    for (const [field, value] of Object.entries({
      event_date,
      start_time,
      end_time,
      registration_start,
      registration_end,
      event_mode,
    })) {
      if (!value) {
        missingFields.push(field);
      }
    }

    if (missingFields.length > 0) {
      return res.status(400).json({
        message: "Required fields are missing",
        missingFields,
      });
    }

    if (!["online", "offline"].includes(event_mode)) {
      return res.status(400).json({
        message: "Invalid event mode",
      });
    }

    if (event_mode === "offline" && !location) {
      return res.status(400).json({
        message: "Location is required",
      });
    }

    if (end_time <= start_time) {
      return res.status(400).json({
        message: "Invalid event timing",
      });
    }

    if (registration_end <= registration_start) {
      return res.status(400).json({
        message: "Invalid registration period",
      });
    }

    if (!Number.isInteger(capacity) || capacity <= 0) {
      return res.status(400).json({
        message: "Invalid capacity",
      });
    }

    const slug =
      name
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-") +
      "-" +
      randomUUID().slice(0, 8);

    const eventId = await Event.createEvent({
      organizer_id: req.user.id,
      name: name.trim(),
      description: description ?? null,
      category: category ?? null,
      slug,
      event_date,
      start_time,
      end_time,
      registration_start,
      registration_end,
      event_mode,
      location: location ?? null,
      capacity: capacity ?? null,
    });

    return res.status(201).json({
      success: true,
      message: "Event created successfully",
      data: {
        id: eventId,
        slug,
        status: "draft",
      },
    });
  } catch (error) {
    console.error("Create event error:", error);

    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};

import { getEvents } from "../models/event.model.js";

export const getAllEvents = async (req, res) => {
  try {
    if (req.user?.role !== "organizer") {
      return res.status(403).json({
        message: "Access denied",
      });
    }

    const events = await getEvents(req.user.id);

    return res.status(200).json({
      success: true,
      total: events.length,
      data: events,
    });
  } catch (error) {
    console.error(error);

    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};

import { updateEvent, deleteEvent } from "../models/event.model.js";

export const updateEventController = async (req, res) => {
  try {
    const { id } = req.params;
    const organizerId = req.user.id;

    if (req.user.role !== "organizer") {
      return res.status(403).json({
        message: "Access denied",
      });
    }

    const {
      name,
      event_date,
      start_time,
      end_time,
      event_mode,
      capacity,
      registration_start,
      registration_end,
    } = req.body;

    if (
      typeof name !== "string" ||
      !name.trim() ||
      !event_date ||
      !start_time ||
      !end_time ||
      !event_mode ||
      !registration_start ||
      !registration_end ||
      !Number.isInteger(capacity) ||
      capacity <= 0
    ) {
      return res.status(400).json({
        message: "Missing or invalid required fields",
      });
    }

    if (!["online", "offline"].includes(event_mode)) {
      return res.status(400).json({
        message: "Invalid event mode",
      });
    }

    if (event_mode === "offline" && !req.body.location) {
      return res.status(400).json({
        message: "Location is required",
      });
    }

    if (end_time <= start_time || registration_end <= registration_start) {
      return res.status(400).json({
        message: "Invalid event or registration timing",
      });
    }

    const result = await updateEvent(id, organizerId, req.body);

    if (result.affectedRows === 0) {
      return res.status(404).json({
        message: "Event not found or not accessible",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Event updated successfully",
    });
  } catch (error) {
    console.error(error);

    return res.status(500).json({
      message: "Internal server error",
    });
  }
};

export const deleteEventController = async (req, res) => {
  try {
    const { id } = req.params;
    const organizerId = req.user.id;

    if (req.user.role !== "organizer") {
      return res.status(403).json({
        message: "Access denied",
      });
    }

    const result = await deleteEvent(id, organizerId);

    if (result.affectedRows === 0) {
      return res.status(404).json({
        message: "Event not found or not accessible",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Event deleted successfully",
    });
  } catch (error) {
    console.error(error);

    return res.status(500).json({
      message: "Internal server error",
    });
  }
};

import {
  getEventById,
  updateEventStatus,
  closeRegistration,
  getEventBySlug,
} from "../models/event.model.js";

// Get single event
export const getSingleEvent = async (req, res) => {
  try {
    const event = await getEventById(req.params.id, req.user.id);

    if (!event) {
      return res.status(404).json({
        message: "Event not found",
      });
    }

    return res.status(200).json({
      success: true,
      data: event,
    });
  } catch (error) {
    console.error(error);

    return res.status(500).json({
      message: "Internal server error",
    });
  }
};

// Publish / Unpublish event
export const publishEventController = async (req, res) => {
  try {
    const { status } = req.body;

    if (!["published", "draft"].includes(status)) {
      return res.status(400).json({
        message: "Invalid event status",
      });
    }

    const result = await updateEventStatus(req.params.id, req.user.id, status);

    if (result.affectedRows === 0) {
      return res.status(404).json({
        message: "Event not found",
      });
    }

    return res.status(200).json({
      success: true,
      message:
        status === "published"
          ? "Event published successfully"
          : "Event unpublished successfully",
    });
  } catch (error) {
    console.error(error);

    return res.status(500).json({
      message: "Internal server error",
    });
  }
};

// Close registration
export const closeRegistrationController = async (req, res) => {
  try {
    const result = await closeRegistration(req.params.id, req.user.id);

    if (result.affectedRows === 0) {
      return res.status(404).json({
        message: "Event not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Registration closed successfully",
    });
  } catch (error) {
    console.error(error);

    return res.status(500).json({
      message: "Internal server error",
    });
  }
};

// Public event
export const getPublicEvent = async (req, res) => {
  try {
    const event = await getEventBySlug(req.params.slug);

    if (!event) {
      return res.status(404).json({
        message: "Event not found or not published",
      });
    }

    return res.status(200).json({
      success: true,
      data: event,
    });
  } catch (error) {
    console.error(error);

    return res.status(500).json({
      message: "Internal server error",
    });
  }
};

export default { createEvent };
