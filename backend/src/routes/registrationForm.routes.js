import express from "express";
import authenticate from "../middlewares/auth.middleware.js";
import organizerOnly from "../middlewares/organizer.middleware.js";
import {
  addRegistrationField,
  createRegistrationForm,
  getRegistrationForm,
  removeRegistrationField,
  updateRegistrationField,
  updateRegistrationForm,
} from "../controllers/registrationForm.controller.js";

const router = express.Router();
router.use("/events", authenticate, organizerOnly);
router.get("/events/:eventId/registration-form", getRegistrationForm);
router.post("/events/:eventId/registration-form", createRegistrationForm);
router.put("/events/:eventId/registration-form", updateRegistrationForm);
router.post("/events/:eventId/registration-form/fields", addRegistrationField);
router.patch(
  "/events/:eventId/registration-form/fields/:fieldId",
  updateRegistrationField,
);
router.delete(
  "/events/:eventId/registration-form/fields/:fieldId",
  removeRegistrationField,
);

export default router;
