import * as PublicEvent from "../models/publicEvent.model.js";

const logFailure = (operation, error) =>
  console.error(`${operation} failed:`, error?.code || "UNKNOWN_ERROR");

export const getPublicEvent = async (req, res) => {
  try {
    if (
      typeof req.params.slug !== "string" ||
      !req.params.slug.trim() ||
      req.params.slug.length > 255
    ) {
      return res
        .status(400)
        .json({ success: false, message: "Invalid event slug" });
    }
    const event = await PublicEvent.getPublicEvent(req.params.slug);
    if (!event)
      return res
        .status(404)
        .json({ success: false, message: "Event not found" });
    return res.status(200).json({ success: true, data: event });
  } catch (error) {
    logFailure("Get public event", error);
    return res
      .status(500)
      .json({ success: false, message: "Internal server error" });
  }
};
