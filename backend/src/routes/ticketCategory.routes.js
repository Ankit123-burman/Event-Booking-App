import express from "express";
import authenticate from "../middlewares/auth.middleware.js";
import organizerOnly from "../middlewares/organizer.middleware.js";
import {
  createEventCategory,
  deleteEventCategory,
  getEventCategories,
  updateEventCategory,
} from "../controllers/ticketCategory.controller.js";

const router = express.Router();
router.use("/events", authenticate, organizerOnly);
router.get("/events/:eventId/ticket-categories", getEventCategories);
router.post("/events/:eventId/ticket-categories", createEventCategory);
router.put(
  "/events/:eventId/ticket-categories/:categoryId",
  updateEventCategory,
);
router.delete(
  "/events/:eventId/ticket-categories/:categoryId",
  deleteEventCategory,
);

export default router;
