import * as TicketCategory from "../models/ticketCategory.model.js";

const uuidPattern =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const validId = (id) => typeof id === "string" && uuidPattern.test(id);

const validateCategory = (body) => {
  if (
    typeof body.name !== "string" ||
    !body.name.trim() ||
    body.name.trim().length > 100
  ) {
    return "name is required and must be 100 characters or fewer";
  }
  if (
    !Number.isInteger(body.capacity) ||
    body.capacity < 1 ||
    body.capacity > 4294967295
  ) {
    return "capacity must be a positive unsigned integer";
  }
  return null;
};

const logFailure = (operation, error) =>
  console.error(`${operation} failed:`, error?.code || "UNKNOWN_ERROR");

export const getEventCategories = async (req, res) => {
  try {
    const { eventId } = req.params;
    if (!validId(eventId)) {
      return res
        .status(400)
        .json({ success: false, message: "Invalid event id" });
    }
    const categories = await TicketCategory.getTicketCategories(
      eventId,
      req.user.id,
    );
    if (!categories)
      return res
        .status(404)
        .json({ success: false, message: "Event not found" });
    return res.status(200).json({ success: true, data: categories });
  } catch (error) {
    logFailure("Get ticket categories", error);
    return res
      .status(500)
      .json({ success: false, message: "Internal server error" });
  }
};

export const createEventCategory = async (req, res) => {
  try {
    const { eventId } = req.params;
    if (!validId(eventId)) {
      return res
        .status(400)
        .json({ success: false, message: "Invalid event id" });
    }
    const validationError = validateCategory(req.body ?? {});
    if (validationError)
      return res.status(400).json({ success: false, message: validationError });

    const result = await TicketCategory.createTicketCategory(
      eventId,
      req.user.id,
      {
        name: req.body.name.trim(),
        capacity: req.body.capacity,
      },
    );
    if (result.kind === "not_found") {
      return res
        .status(404)
        .json({ success: false, message: "Event not found" });
    }
    if (result.kind === "event_capacity_exceeded") {
      return res.status(409).json({
        success: false,
        message: "Combined ticket category capacity exceeds event capacity",
      });
    }
    return res.status(201).json({ success: true, data: { id: result.id } });
  } catch (error) {
    logFailure("Create ticket category", error);
    if (error?.code === "ER_DUP_ENTRY") {
      return res.status(409).json({
        success: false,
        message: "A category with this name already exists",
      });
    }
    return res
      .status(500)
      .json({ success: false, message: "Internal server error" });
  }
};

export const updateEventCategory = async (req, res) => {
  try {
    const { eventId, categoryId } = req.params;
    if (!validId(eventId) || !validId(categoryId)) {
      return res
        .status(400)
        .json({ success: false, message: "Invalid event or category id" });
    }
    const validationError = validateCategory(req.body ?? {});
    if (validationError)
      return res.status(400).json({ success: false, message: validationError });

    const result = await TicketCategory.updateTicketCategory(
      eventId,
      req.user.id,
      categoryId,
      {
        name: req.body.name.trim(),
        capacity: req.body.capacity,
      },
    );
    if (result.kind === "not_found") {
      return res
        .status(404)
        .json({ success: false, message: "Event or category not found" });
    }
    if (result.kind === "below_registered") {
      return res.status(409).json({
        success: false,
        message:
          "Category capacity cannot be lower than existing registrations",
      });
    }
    if (result.kind === "event_capacity_exceeded") {
      return res.status(409).json({
        success: false,
        message: "Combined ticket category capacity exceeds event capacity",
      });
    }
    return res
      .status(200)
      .json({ success: true, message: "Ticket category updated" });
  } catch (error) {
    logFailure("Update ticket category", error);
    if (error?.code === "ER_DUP_ENTRY") {
      return res.status(409).json({
        success: false,
        message: "A category with this name already exists",
      });
    }
    return res
      .status(500)
      .json({ success: false, message: "Internal server error" });
  }
};

export const deleteEventCategory = async (req, res) => {
  try {
    const { eventId, categoryId } = req.params;
    if (!validId(eventId) || !validId(categoryId)) {
      return res
        .status(400)
        .json({ success: false, message: "Invalid event or category id" });
    }
    const result = await TicketCategory.deleteTicketCategory(
      eventId,
      req.user.id,
      categoryId,
    );
    if (result.kind === "not_found") {
      return res
        .status(404)
        .json({ success: false, message: "Event or category not found" });
    }
    if (result.kind === "has_registrations") {
      return res.status(409).json({
        success: false,
        message: "Cannot delete a category with existing registrations",
      });
    }
    return res
      .status(200)
      .json({ success: true, message: "Ticket category deleted" });
  } catch (error) {
    logFailure("Delete ticket category", error);
    return res
      .status(500)
      .json({ success: false, message: "Internal server error" });
  }
};
