import express from "express";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";
import cookieParser from "cookie-parser";
import dotenv from "dotenv";
import authRoutes from "./routes/auth.routes.js";
import eventRoutes from "./routes/event.routes.js";
import platformRoutes from "./routes/platform.routes.js";
import publicRoutes from "./routes/public.routes.js";

dotenv.config();
const app = express();

// Middlewares
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());
app.use(helmet());
app.use(morgan("dev"));

app.use(
  cors({
    origin: process.env.CLIENT_URL,
    credentials: true,
  }),
);

app.use("/", authRoutes);
app.use("/", publicRoutes);
app.use("/", eventRoutes);
app.use("/", platformRoutes);

// Hello API
app.get("/api/hello", (req, res) => {
  res.status(200).json({
    success: true,
    message: "Hello from Event Platform API",
  });
});

export default app;
