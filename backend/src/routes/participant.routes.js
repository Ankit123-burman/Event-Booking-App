import express from "express";
import authenticate from "../middlewares/auth.middleware.js";
import organizerOnly from "../middlewares/organizer.middleware.js";
import {
  exportEventParticipants,
  getEventParticipant,
  getEventParticipants,
} from "../controllers/participant.controller.js";

const router = express.Router();
router.use("/events", authenticate, organizerOnly);
router.get("/events/:eventId/participants/export.csv", exportEventParticipants);
router.get("/events/:eventId/participants", getEventParticipants);
router.get("/events/:eventId/participants/:bookingId", getEventParticipant);

export default router;
