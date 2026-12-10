import express from "express";
import authenticate from "../middlewares/auth.middleware.js";

import {
  createEvent,
  getAllEvents,
  updateEventController,
  deleteEventController,
  getSingleEvent,
  publishEventController,
  closeRegistrationController,
  getPublicEvent,
} from "../controllers/event.controller.js";

const router = express.Router();

const organizerOnly = (req, res, next) => {
  if (req.user?.role !== "organizer") {
    return res.status(403).json({
      message: "Access denied",
    });
  }

  next();
};

// Public route
router.get("/events/public/:slug", getPublicEvent);

// Protected routes
router.use("/events", authenticate, organizerOnly);

router.post("/events", createEvent);

router.get("/events", getAllEvents);

router.get("/events/:id", getSingleEvent);

router.put("/events/:id", updateEventController);

router.delete("/events/:id", deleteEventController);

router.patch("/events/:id/publish", publishEventController);

router.patch("/events/:id/close-registration", closeRegistrationController);

export default router;
