import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";

import {
  createUser,
  findUserByEmail,
  findUserById,
} from "../models/user.model.js";

const cookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax",
  path: "/",
};

const logFailure = (operation, error) =>
  console.error(`${operation} failed:`, error?.code || "UNKNOWN_ERROR");

// Register
export const register = async (req, res) => {
  try {
    const { name, email, password, phone, logo_url, description } =
      req.body ?? {};

    if (
      typeof name !== "string" ||
      !name.trim() ||
      name.trim().length > 100 ||
      typeof email !== "string" ||
      !email.trim() ||
      email.trim().length > 255 ||
      typeof password !== "string" ||
      !password ||
      typeof phone !== "string" ||
      !phone.trim() ||
      phone.trim().length > 20
    ) {
      return res.status(400).json({
        success: false,
        message:
          "name, email, password, and phone are required and must fit the database column limits",
      });
    }

    const normalizedEmail = email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
      return res.status(400).json({
        success: false,
        message: "Email address is invalid",
      });
    }
    if (password.length < 8 || bcrypt.truncates(password)) {
      return res.status(400).json({
        success: false,
        message: "Invalid password length",
      });
    }
    if (
      logo_url != null &&
      (typeof logo_url !== "string" || logo_url.length > 500)
    ) {
      return res
        .status(400)
        .json({
          success: false,
          message: "logo_url must be a string of at most 500 characters",
        });
    }
    if (description != null && typeof description !== "string") {
      return res
        .status(400)
        .json({
          success: false,
          message: "description must be a string or null",
        });
    }

    const existingUser = await findUserByEmail(normalizedEmail);

    if (existingUser) {
      return res.status(409).json({
        success: false,
        message: "Email already registered",
      });
    }

    const hashedPassword = await bcrypt.hash(password, 12);

    await createUser({
      name: name.trim(),
      email: normalizedEmail,
      password: hashedPassword,
      phone: phone.trim(),
      logo_url: logo_url ?? null,
      description: description ?? null,
    });

    return res.status(201).json({
      success: true,
      message: "Organization registered successfully",
    });
  } catch (error) {
    if (error.code === "ER_DUP_ENTRY") {
      return res.status(409).json({
        success: false,
        message: "Email already registered",
      });
    }

    logFailure("Register", error);

    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};

// Login
export const login = async (req, res) => {
  try {
    const { email, password } = req.body ?? {};

    if (
      typeof email !== "string" ||
      typeof password !== "string" ||
      !email.trim() ||
      !password
    ) {
      return res.status(400).json({
        success: false,
        message: "Email and password are required",
      });
    }

    const user = await findUserByEmail(email.trim().toLowerCase());

    if (!user || !(await bcrypt.compare(password, user.password))) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password",
      });
    }

    const token = jwt.sign(
      {
        id: user.id,
        role: user.role,
      },
      process.env.JWT_SECRET,
      { expiresIn: "1d", algorithm: "HS256" },
    );

    res.cookie("access_token", token, {
      ...cookieOptions,
      maxAge: 24 * 60 * 60 * 1000,
    });

    return res.status(200).json({
      success: true,
      message: "Login successful",
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
    });
  } catch (error) {
    logFailure("Login", error);

    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};

// Logout
export const logout = (req, res) => {
  res.clearCookie("access_token", cookieOptions);

  return res.status(200).json({
    success: true,
    message: "Logout successful",
  });
};

// Current user
export const getMe = async (req, res) => {
  try {
    if (!req.user?.id) {
      return res.status(401).json({
        success: false,
        message: "Invalid authentication token",
      });
    }
    const user = await findUserById(req.user.id);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    return res.status(200).json({
      success: true,
      user,
    });
  } catch (error) {
    logFailure("Get profile", error);

    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};
