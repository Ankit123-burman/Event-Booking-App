import * as Booking from "../models/booking.model.js";
import { sendRegistrationConfirmation } from "../services/email.service.js";

const uuidPattern =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const logFailure = (operation, error) =>
  console.error(`${operation} failed:`, error?.code || "UNKNOWN_ERROR");

export const createPublicRegistration = async (req, res) => {
  try {
    if (typeof req.params.slug !== "string" || req.params.slug.length > 255) {
      return res
        .status(400)
        .json({ success: false, message: "Invalid event slug" });
    }
    const { ticket_category_id: categoryId } = req.body ?? {};
    if (typeof categoryId !== "string" || !uuidPattern.test(categoryId)) {
      return res
        .status(400)
        .json({ success: false, message: "ticket_category_id must be a UUID" });
    }

    const result = await Booking.createRegistration({
      slug: req.params.slug,
      categoryId,
      body: req.body,
    });
    if (result.kind === "not_found") {
      return res
        .status(404)
        .json({ success: false, message: "Event not found" });
    }
    if (result.kind === "unpublished") {
      return res
        .status(404)
        .json({ success: false, message: "Event is not published" });
    }
    if (result.kind === "closed" || result.kind === "outside_window") {
      return res.status(409).json({
        success: false,
        message: "Registration is not currently available",
      });
    }
    if (result.kind === "category_not_found") {
      return res.status(404).json({
        success: false,
        message: "Ticket category not found for this event",
      });
    }
    if (result.kind === "form_not_found") {
      return res.status(409).json({
        success: false,
        message: "Event registration form is not configured",
      });
    }
    if (result.kind === "invalid_answers") {
      return res.status(400).json({
        success: false,
        message: result.error,
        ...(result.field ? { field: result.field } : {}),
        ...(result.unknownFields
          ? { unknownFields: result.unknownFields }
          : {}),
      });
    }
    if (result.kind === "event_full" || result.kind === "category_full") {
      return res.status(409).json({
        success: false,
        message: "No seats remain in the selected capacity",
      });
    }

    let confirmationEmail = { sent: false, reason: "not_configured" };
    try {
      await sendRegistrationConfirmation(result.booking);
      confirmationEmail = { sent: true };
    } catch (error) {
      logFailure("Send registration confirmation", error);
      confirmationEmail = {
        sent: false,
        reason:
          error?.code === "EMAIL_NOT_CONFIGURED"
            ? "not_configured"
            : "delivery_failed",
      };
    }

    return res.status(201).json({
      success: true,
      message: confirmationEmail.sent
        ? "Registration confirmed"
        : "Registration saved, but the confirmation email could not be sent",
      data: result.booking,
      confirmationEmail,
    });
  } catch (error) {
    logFailure("Create registration", error);
    return res
      .status(500)
      .json({ success: false, message: "Internal server error" });
  }
};
