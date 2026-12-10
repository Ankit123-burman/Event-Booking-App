import express from "express";
import authenticate from "../middlewares/auth.middleware.js";
import organizerOnly from "../middlewares/organizer.middleware.js";
import {
  addLandingSection,
  createLandingPage,
  getLandingPage,
  previewLandingPage,
  removeLandingSection,
  reorderLandingSections,
  setLandingPagePublished,
  updateLandingPage,
} from "../controllers/landingPage.controller.js";

const router = express.Router();
router.use("/events", authenticate, organizerOnly);
router.get("/events/:eventId/landing-page", getLandingPage);
router.get("/events/:eventId/landing-page/preview", previewLandingPage);
router.post("/events/:eventId/landing-page", createLandingPage);
router.put("/events/:eventId/landing-page", updateLandingPage);
router.patch("/events/:eventId/landing-page/publish", setLandingPagePublished);
router.post("/events/:eventId/landing-page/sections", addLandingSection);
router.patch(
  "/events/:eventId/landing-page/sections/reorder",
  reorderLandingSections,
);
router.delete(
  "/events/:eventId/landing-page/sections/:sectionId",
  removeLandingSection,
);

export default router;
