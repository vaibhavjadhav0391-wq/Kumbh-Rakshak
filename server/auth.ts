import type { Express, NextFunction, Request, Response } from "express";
import session from "express-session";
import connectPgSimple from "connect-pg-simple";
import createMemoryStore from "memorystore";
import { randomInt } from "crypto";
import { z } from "zod";
import type { User } from "@shared/schema";
import { pool } from "./db";
import { hashPassword, sanitizeUser, verifyPassword } from "./password";
import { storage } from "./storage";
import { sendAdminOtpEmail, sendWelcomeEmail } from "./email";

declare module "express-session" {
  interface SessionData {
    userId?: string;
    pendingAdminId?: string;
    pendingAdminOtp?: string;
    pendingAdminOtpExpiresAt?: number;
  }
}

declare global {
  namespace Express {
    interface Request {
      currentUser?: User;
    }
  }
}

const registerSchema = z.object({
  email: z.string().email("Invalid email address"),
  password: z.string().min(6, "Password must be at least 6 characters"),
  name: z.string().min(2, "Name must be at least 2 characters"),
  phone: z.string().optional(),
  emergencyContact: z.string().optional(),
  age: z.number().int().min(1).max(120).optional(),
  bloodGroup: z.string().optional(),
  guardianContact: z.string().optional(),
  language: z.string().optional(),
});

const loginSchema = z.object({
  email: z.string().email("Invalid email address"),
  password: z.string().min(1, "Password is required"),
});

const adminOtpSchema = z.object({
  otp: z.string().length(6, "OTP must be 6 digits"),
});

const adminSetupSchema = z.object({
  name: z.string().min(2, "Name must be at least 2 characters"),
  email: z.string().email("Invalid email address"),
  password: z.string().min(6, "Password must be at least 6 characters"),
  phone: z.string().optional(),
});

/**
 * Configures Express session middleware with PostgreSQL store when available
 * or an in-memory store for local development.
 */
export function setupSessionMiddleware(app: Express): void {
  const MemoryStore = createMemoryStore(session);
  const PgStore = connectPgSimple(session);

  app.set("trust proxy", 1);

  const sessionStore = pool
    ? new PgStore({
        pool,
        createTableIfMissing: true,
      })
    : new MemoryStore({
        checkPeriod: 24 * 60 * 60 * 1000,
      });

  app.use(
    session({
      secret: process.env.SESSION_SECRET || "kumbh-rakshak-dev-session-secret-change-in-prod",
      resave: false,
      saveUninitialized: false,
      store: sessionStore,
      cookie: {
        httpOnly: true,
        sameSite: "lax",
        secure: "auto",
        maxAge: 7 * 24 * 60 * 60 * 1000,
      },
    }),
  );
}

async function resolveSessionUser(req: Request): Promise<User | null> {
  const userId = req.session?.userId;
  if (!userId) return null;
  const user = await storage.getUser(userId);
  if (!user || user.isBlocked) return null;
  req.currentUser = user;
  return user;
}

/**
 * Express middleware requiring an authenticated, unblocked user session.
 */
export async function requireAuth(req: Request, res: Response, next: NextFunction) {
  try {
    const user = await resolveSessionUser(req);
    if (!user) {
      return res.status(401).json({ message: "Authentication required" });
    }
    return next();
  } catch (error) {
    return next(error);
  }
}

/**
 * Express middleware requiring an authenticated administrator session.
 */
export async function requireAdmin(req: Request, res: Response, next: NextFunction) {
  try {
    const user = await resolveSessionUser(req);
    if (!user) {
      return res.status(401).json({ message: "Authentication required" });
    }
    if (user.role !== "admin") {
      return res.status(403).json({ message: "Administrator access required" });
    }
    return next();
  } catch (error) {
    return next(error);
  }
}

/**
 * Registers authentication and admin 2FA routes.
 */
export function registerAuthRoutes(app: Express): void {
  app.post("/api/auth/register", async (req, res) => {
    try {
      const data = registerSchema.parse(req.body);
      const existing = await storage.getUserByEmail(data.email);
      if (existing) {
        return res.status(409).json({ message: "An account with this email already exists" });
      }

      const user = await storage.createUser({
        email: data.email,
        password: hashPassword(data.password),
        name: data.name,
        phone: data.phone ?? null,
        emergencyContact: data.emergencyContact ?? null,
        age: data.age ?? null,
        bloodGroup: data.bloodGroup ?? null,
        guardianContact: data.guardianContact ?? null,
        language: data.language ?? "en",
        role: "user",
        isVerified: false,
        isBlocked: false,
        savedRoutes: [],
      });

      req.session.userId = user.id;

      const welcomeResult = await sendWelcomeEmail({
        to: user.email,
        name: user.name,
        qrId: user.qrId,
      });

      res.status(201).json({ user: sanitizeUser(user), welcomeEmailSent: welcomeResult.sent });
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: error.errors[0]?.message || "Invalid registration data", errors: error.errors });
      }
      console.error("Registration error:", error);
      res.status(500).json({ message: "Failed to register account" });
    }
  });

  app.post("/api/auth/login", async (req, res) => {
    try {
      const { email, password } = loginSchema.parse(req.body);
      const user = await storage.getUserByEmail(email);

      if (!user || !verifyPassword(password, user.password)) {
        return res.status(401).json({ message: "Invalid email or password" });
      }

      if (user.isBlocked) {
        return res.status(403).json({ message: "Your account has been blocked. Contact support." });
      }

      req.session.userId = user.id;
      res.json({ user: sanitizeUser(user) });
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: error.errors[0]?.message || "Invalid credentials", errors: error.errors });
      }
      console.error("Login error:", error);
      res.status(500).json({ message: "Login failed" });
    }
  });

  app.post("/api/auth/logout", (req, res) => {
    req.session.destroy((err) => {
      if (err) {
        console.error("Logout error:", err);
        return res.status(500).json({ message: "Failed to logout" });
      }
      res.clearCookie("connect.sid", {
        httpOnly: true,
        sameSite: "lax",
        path: "/",
      });
      res.json({ success: true });
    });
  });

  app.get("/api/auth/me", async (req, res) => {
    try {
      const user = await resolveSessionUser(req);
      if (!user) {
        return res.status(401).json({ user: null });
      }
      res.json({ user: sanitizeUser(user) });
    } catch (error) {
      console.error("Session lookup error:", error);
      res.status(500).json({ message: "Failed to verify session" });
    }
  });

  app.get("/api/admin/status", async (_req, res) => {
    try {
      const users = await storage.getAllUsers();
      const hasAdmin = users.some((u) => u.role === "admin");
      res.json({ needsSetup: !hasAdmin });
    } catch (error) {
      console.error("Admin status error:", error);
      res.status(500).json({ message: "Failed to check admin setup status" });
    }
  });

  app.post("/api/admin/setup", async (req, res) => {
    try {
      const users = await storage.getAllUsers();
      const hasAdmin = users.some((u) => u.role === "admin");
      if (hasAdmin) {
        return res.status(403).json({ message: "An admin account already exists. Please sign in." });
      }

      const data = adminSetupSchema.parse(req.body);
      const existing = await storage.getUserByEmail(data.email);
      if (existing) {
        return res.status(409).json({ message: "Email is already registered" });
      }

      const admin = await storage.createUser({
        email: data.email,
        password: hashPassword(data.password),
        name: data.name,
        phone: data.phone ?? null,
        role: "admin",
        isVerified: true,
        isBlocked: false,
        savedRoutes: [],
        language: "en",
      });

      req.session.userId = admin.id;
      res.status(201).json({ user: sanitizeUser(admin) });
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: error.errors[0]?.message || "Invalid admin setup data" });
      }
      console.error("Admin setup error:", error);
      res.status(500).json({ message: "Failed to create admin account" });
    }
  });

  app.post("/api/admin/login", async (req, res) => {
    try {
      const { email, password } = loginSchema.parse(req.body);
      const user = await storage.getUserByEmail(email);

      if (!user || user.role !== "admin" || !verifyPassword(password, user.password)) {
        return res.status(401).json({ message: "Invalid admin credentials" });
      }

      if (user.isBlocked) {
        return res.status(403).json({ message: "Admin account is disabled" });
      }

      const otp = randomInt(100000, 999999).toString();
      req.session.pendingAdminId = user.id;
      req.session.pendingAdminOtp = otp;
      req.session.pendingAdminOtpExpiresAt = Date.now() + 5 * 60 * 1000;

      const emailResult = await sendAdminOtpEmail({
        to: user.email,
        name: user.name,
        otp,
      });

      const showFallbackOtp = !emailResult.sent && process.env.HIDE_DEMO_OTP !== "true";
      if (!emailResult.sent) {
        console.log(`🔐 Admin 2FA fallback OTP for ${user.email}: ${otp} (${emailResult.error || "email failed"})`);
      }

      res.json({
        otpRequired: true,
        emailSent: emailResult.sent,
        emailError: emailResult.error,
        email: user.email,
        message: emailResult.sent
          ? `2FA OTP sent to your admin email (${user.email}).`
          : emailResult.error || "OTP generated (email delivery unavailable; temporary fallback OTP shown).",
        demoOtp: showFallbackOtp ? otp : undefined,
      });
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: error.errors[0]?.message || "Invalid credentials" });
      }
      console.error("Admin login error:", error);
      res.status(500).json({ message: "Admin login failed" });
    }
  });

  app.post("/api/admin/verify-otp", async (req, res) => {
    try {
      const { otp } = adminOtpSchema.parse(req.body);
      const { pendingAdminId, pendingAdminOtp, pendingAdminOtpExpiresAt } = req.session;

      if (!pendingAdminId || !pendingAdminOtp || !pendingAdminOtpExpiresAt) {
        return res.status(400).json({ message: "No pending admin login session. Please login again." });
      }

      if (Date.now() > pendingAdminOtpExpiresAt) {
        delete req.session.pendingAdminId;
        delete req.session.pendingAdminOtp;
        delete req.session.pendingAdminOtpExpiresAt;
        return res.status(401).json({ message: "OTP has expired. Please login again." });
      }

      if (otp !== pendingAdminOtp) {
        return res.status(401).json({ message: "Invalid OTP" });
      }

      const admin = await storage.getUser(pendingAdminId);
      if (!admin || admin.role !== "admin" || admin.isBlocked) {
        return res.status(403).json({ message: "Admin access denied" });
      }

      delete req.session.pendingAdminId;
      delete req.session.pendingAdminOtp;
      delete req.session.pendingAdminOtpExpiresAt;
      req.session.userId = admin.id;

      res.json({ user: sanitizeUser(admin) });
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: error.errors[0]?.message || "Invalid OTP" });
      }
      console.error("Admin OTP verify error:", error);
      res.status(500).json({ message: "OTP verification failed" });
    }
  });
}
