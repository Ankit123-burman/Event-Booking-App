import express from "express";
import { getPublicEvent } from "../controllers/publicEvent.controller.js";
import { createPublicRegistration } from "../controllers/booking.controller.js";

const router = express.Router();
router.get("/public/events/:slug", getPublicEvent);
router.get("/events/public/:slug", getPublicEvent);
router.post("/public/events/:slug/registrations", createPublicRegistration);

export default router;
