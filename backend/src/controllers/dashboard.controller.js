import * as Dashboard from "../models/dashboard.model.js";

const uuidPattern =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const logFailure = (operation, error) =>
  console.error(`${operation} failed:`, error?.code || "UNKNOWN_ERROR");

export const getOrganizationDashboard = async (req, res) => {
  try {
    const data = await Dashboard.getOrganizationDashboard(req.user.id);
    return res.status(200).json({ success: true, data });
  } catch (error) {
    logFailure("Get organization dashboard", error);
    return res
      .status(500)
      .json({ success: false, message: "Internal server error" });
  }
};

export const getEventDashboard = async (req, res) => {
  try {
    if (!uuidPattern.test(req.params.eventId)) {
      return res
        .status(400)
        .json({ success: false, message: "Invalid event id" });
    }
    const data = await Dashboard.getEventDashboard(
      req.params.eventId,
      req.user.id,
    );
    if (!data)
      return res
        .status(404)
        .json({ success: false, message: "Event not found" });
    return res.status(200).json({ success: true, data });
  } catch (error) {
    logFailure("Get event dashboard", error);
    return res
      .status(500)
      .json({ success: false, message: "Internal server error" });
  }
};
