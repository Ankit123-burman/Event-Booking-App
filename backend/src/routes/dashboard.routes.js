import express from "express";
import authenticate from "../middlewares/auth.middleware.js";
import organizerOnly from "../middlewares/organizer.middleware.js";
import {
  getEventDashboard,
  getOrganizationDashboard,
} from "../controllers/dashboard.controller.js";

const router = express.Router();
router.use("/dashboard", authenticate, organizerOnly);
router.use("/events", authenticate, organizerOnly);
router.get("/dashboard/organization", getOrganizationDashboard);
router.get("/events/:eventId/dashboard", getEventDashboard);

export default router;
