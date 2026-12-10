import express from "express";
import dashboardRoutes from "./dashboard.routes.js";
import landingPageRoutes from "./landingPage.routes.js";
import participantRoutes from "./participant.routes.js";
import registrationFormRoutes from "./registrationForm.routes.js";
import ticketCategoryRoutes from "./ticketCategory.routes.js";

const router = express.Router();
router.use("/", ticketCategoryRoutes);
router.use("/", landingPageRoutes);
router.use("/", registrationFormRoutes);
router.use("/", participantRoutes);
router.use("/", dashboardRoutes);

export default router;
