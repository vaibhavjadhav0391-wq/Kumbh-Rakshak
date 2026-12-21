import type { Express, Response } from "express";
import { createServer, type Server } from "http";
import { z } from "zod";
import { registerAuthRoutes, requireAdmin, requireAuth } from "./auth";
import { hashPassword, sanitizeUser } from "./password";
import { storage, storageMode } from "./storage";
import { sendWelcomeEmail } from "./email";
import { generateGeminiChatReply } from "./gemini";
import { broadcastEvent, setupWebSocketServer } from "./ws";

const createUserSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
  name: z.string().min(2),
  phone: z.string().optional(),
  emergencyContact: z.string().optional(),
  role: z.enum(["user", "admin"]).optional(),
});

const updateUserSchema = z.object({
  name: z.string().min(2).optional(),
  phone: z.string().nullable().optional(),
  emergencyContact: z.string().nullable().optional(),
  age: z.number().int().min(1).max(120).nullable().optional(),
  bloodGroup: z.string().nullable().optional(),
  guardianContact: z.string().nullable().optional(),
  currentLocation: z.string().nullable().optional(),
  savedRoutes: z.array(z.string()).optional(),
  language: z.string().optional(),
  isVerified: z.boolean().optional(),
  isBlocked: z.boolean().optional(),
  role: z.enum(["user", "admin"]).optional(),
});

const updateSelfProfileSchema = updateUserSchema.omit({
  isVerified: true,
  isBlocked: true,
  role: true,
});

const createAlertSchema = z.object({
  title: z.string().min(1),
  message: z.string().min(1),
  alertType: z.enum(["crowd", "weather", "emergency", "route"]),
  priority: z.enum(["low", "medium", "high", "critical"]),
  location: z.string().optional(),
});

const updateAlertSchema = createAlertSchema.partial().extend({
  isActive: z.boolean().optional(),
});

const createEventSchema = z.object({
  name: z.string().min(1),
  description: z.string().optional(),
  location: z.string().min(1),
  dateTime: z.string(),
  duration: z.number().int().positive().optional(),
  liveStreamUrl: z.string().optional(),
  isLive: z.boolean().optional(),
});

const updateEventSchema = createEventSchema.partial();

const createLostFoundSchema = z.object({
  type: z.enum(["missing_person", "missing_item", "found_person", "found_item"]),
  name: z.string().optional(),
  category: z.string().optional(),
  priority: z.enum(["low", "medium", "high", "critical"]).optional(),
  caseNumber: z.string().optional(),
  reportedBy: z.string().min(1).optional(),
  contactPhone: z.string().min(1),
  description: z.string().min(1),
  lastSeenLocation: z.string().optional(),
  lastSeenTime: z.string().optional(),
});

const updateLostFoundSchema = z.object({
  status: z.enum(["active", "found", "resolved", "closed"]).optional(),
  isApproved: z.boolean().optional(),
  assignedOfficer: z.string().nullable().optional(),
  description: z.string().min(1).optional(),
  lastSeenLocation: z.string().nullable().optional(),
});

const createCleanlinessReportSchema = z.object({
  location: z.string().min(1),
  facilityType: z.enum(["toilet", "ghat", "general"]),
  rating: z.number().int().min(1).max(5),
  feedback: z.string().optional(),
  reportedBy: z.string().min(1),
});

const updateCleanlinessReportSchema = z.object({
  isResolved: z.boolean().optional(),
  assignedStaff: z.string().nullable().optional(),
});

const createCrowdDataSchema = z.object({
  location: z.string().min(1),
  latitude: z.string(),
  longitude: z.string(),
  crowdCount: z.number().int().min(0),
  densityLevel: z.enum(["low", "medium", "high", "critical"]),
});

const updateCrowdDataSchema = createCrowdDataSchema.partial();

const createHelpBoothSchema = z.object({
  name: z.string().min(1),
  location: z.string().min(1),
  latitude: z.string(),
  longitude: z.string(),
  volunteers: z.array(z.string()).optional(),
  isActive: z.boolean().optional(),
  contactNumber: z.string().optional(),
  services: z.array(z.string()).optional(),
});

const updateHelpBoothSchema = createHelpBoothSchema.partial();

const createContactSchema = z.object({
  name: z.string().min(1),
  email: z.string().email().or(z.literal("")).optional().default(""),
  phone: z.string().optional(),
  subject: z.string().min(1),
  message: z.string().min(1),
  category: z.string().optional(),
});

const createCrowdReportSchema = z.object({
  location: z.string().min(1),
  reportType: z.string().min(1),
  severity: z.enum(["low", "medium", "high"]).optional(),
  description: z.string().optional(),
  reportedBy: z.string().optional(),
  userLocation: z.object({ lat: z.number(), lng: z.number() }).nullable().optional(),
});

const createAssistanceSchema = z.object({
  requestType: z.string().min(1),
  location: z.string().min(1),
  description: z.string().optional(),
  urgency: z.enum(["low", "medium", "high", "critical"]).optional(),
  contactPhone: z.string().optional(),
  reportedBy: z.string().optional(),
  userLocation: z.object({ lat: z.number(), lng: z.number() }).nullable().optional(),
});

const createChatMessageSchema = z.object({
  userId: z.string().optional(),
  message: z.string().min(1),
  response: z.string().optional(),
  language: z.string().optional(),
  sessionId: z.string().optional(),
});

const EMERGENCY_LOG_SCHEMA = z.object({
  service: z.string().min(1),
  number: z.string().min(1),
  userLocation: z.object({ lat: z.number(), lng: z.number() }).nullable().optional(),
});

function handleRouteError(res: Response, error: unknown, fallbackMessage: string) {
  if (error instanceof z.ZodError) {
    return res.status(400).json({
      message: error.errors[0]?.message || "Validation error",
      errors: error.errors,
    });
  }
  console.error(fallbackMessage, error);
  return res.status(500).json({ message: fallbackMessage });
}

export async function registerRoutes(app: Express): Promise<Server> {
  registerAuthRoutes(app);

  // Health & Config endpoints
  app.get("/api/health", (_req, res) => {
    res.json({ ok: true, storage: storageMode, timestamp: new Date().toISOString() });
  });

  app.get("/api/config", (_req, res) => {
    const emailjsConfig = {
      serviceId: process.env.EMAILJS_SERVICE_ID,
      templateId: process.env.EMAILJS_TEMPLATE_ID,
      publicKey: process.env.EMAILJS_PUBLIC_KEY,
    };
    res.json({
      emailjs: emailjsConfig,
      storage: storageMode,
    });
  });

  // Contact submissions
  app.post("/api/contact/store", async (req, res) => {
    try {
      const data = createContactSchema.parse(req.body);
      const saved = await storage.createContactSubmission(data);
      res.status(201).json({
        success: true,
        message: "Contact data stored successfully",
        id: saved.id,
        submission: saved,
      });
    } catch (error) {
      handleRouteError(res, error, "Failed to store contact data");
    }
  });

  app.get("/api/contact/submissions", requireAdmin, async (_req, res) => {
    try {
      const submissions = await storage.getAllContactSubmissions();
      res.json({ submissions });
    } catch (error) {
      handleRouteError(res, error, "Failed to retrieve contact submissions");
    }
  });

  app.patch("/api/contact/submissions/:id", requireAdmin, async (req, res) => {
    try {
      const statusSchema = z.object({ status: z.enum(["new", "reviewed", "resolved"]) });
      const { status } = statusSchema.parse(req.body);
      const updated = await storage.updateContactSubmission(req.params.id, { status });
      res.json(updated);
    } catch (error) {
      handleRouteError(res, error, "Failed to update contact submission");
    }
  });

  // Users endpoints (admin-protected, sanitized)
  app.get("/api/users", requireAdmin, async (_req, res) => {
    try {
      const users = await storage.getAllUsers();
      res.json(users.map(sanitizeUser));
    } catch (error) {
      handleRouteError(res, error, "Failed to fetch users");
    }
  });

  app.post("/api/users", requireAdmin, async (req, res) => {
    try {
      const userData = createUserSchema.parse(req.body);
      const existing = await storage.getUserByEmail(userData.email);
      if (existing) {
        return res.status(409).json({ message: "Email already registered" });
      }
      const user = await storage.createUser({
        ...userData,
        password: hashPassword(userData.password),
        role: userData.role ?? "user",
      });
      void sendWelcomeEmail({ to: user.email, name: user.name, qrId: user.qrId });
      res.status(201).json(sanitizeUser(user));
    } catch (error) {
      handleRouteError(res, error, "Failed to create user");
    }
  });

  app.post("/api/users/send-welcome", requireAdmin, async (req, res) => {
    try {
      const schema = z.object({ userId: z.string().optional() });
      const { userId } = schema.parse(req.body ?? {});

      const targets = userId
        ? [await storage.getUser(userId)].filter((u): u is NonNullable<typeof u> => Boolean(u))
        : (await storage.getAllUsers()).filter((u) => u.role !== "admin" && !u.isBlocked);

      if (targets.length === 0) {
        return res.json({ sentCount: 0, totalCount: 0, message: "No eligible registered users found." });
      }

      const results = await Promise.all(
        targets.map(async (u) => ({
          email: u.email,
          result: await sendWelcomeEmail({ to: u.email, name: u.name, qrId: u.qrId }),
        })),
      );

      const sentCount = results.filter((r) => r.result.sent).length;
      const firstError = results.find((r) => !r.result.sent)?.result.error;
      res.json({
        sentCount,
        totalCount: targets.length,
        error: firstError,
      });
    } catch (error) {
      handleRouteError(res, error, "Failed to send welcome emails");
    }
  });

  app.patch("/api/users/me", requireAuth, async (req, res) => {
    try {
      const updates = updateSelfProfileSchema.parse(req.body);
      const updated = await storage.updateUser(req.currentUser!.id, updates);
      res.json(sanitizeUser(updated));
    } catch (error) {
      handleRouteError(res, error, "Failed to update profile");
    }
  });

  app.patch("/api/users/:id", requireAdmin, async (req, res) => {
    try {
      const updates = updateUserSchema.parse(req.body);
      const user = await storage.updateUser(req.params.id, updates);
      res.json(sanitizeUser(user));
    } catch (error) {
      handleRouteError(res, error, "Failed to update user");
    }
  });

  app.delete("/api/users/:id", requireAdmin, async (req, res) => {
    try {
      if (req.params.id === req.currentUser?.id) {
        return res.status(400).json({ message: "Cannot delete your own active admin account" });
      }
      const deleted = await storage.deleteUser(req.params.id);
      if (!deleted) {
        return res.status(404).json({ message: "User not found" });
      }
      res.json({ success: true });
    } catch (error) {
      handleRouteError(res, error, "Failed to delete user");
    }
  });

  // Public QR Code lookup endpoint (PII-minimized)
  app.get("/api/qr/:qrId", async (req, res) => {
    try {
      const user = await storage.getUserByQrId(req.params.qrId);
      if (!user) {
        return res.status(404).json({ message: "User profile not found" });
      }

      res.json({
        id: user.qrId,
        name: user.name,
        phone: user.phone || "",
        emergencyContact: user.emergencyContact || "",
        bloodGroup: user.bloodGroup || "",
        isVerified: user.isVerified,
        generated: user.createdAt?.toISOString() || new Date().toISOString(),
        platform: "Kumbh Rakshak",
      });
    } catch (error) {
      handleRouteError(res, error, "Failed to fetch user profile");
    }
  });

  // Safety Alerts endpoints
  app.get("/api/safety-alerts", async (_req, res) => {
    try {
      const alerts = await storage.getAllSafetyAlerts();
      res.json(alerts);
    } catch (error) {
      handleRouteError(res, error, "Failed to fetch safety alerts");
    }
  });

  app.post("/api/safety-alerts", requireAdmin, async (req, res) => {
    try {
      const alertData = createAlertSchema.parse(req.body);
      const alert = await storage.createSafetyAlert({
        ...alertData,
        isActive: true,
        createdBy: req.currentUser?.name || "Admin",
      });
      broadcastEvent("safety_alert", alert);
      res.status(201).json(alert);
    } catch (error) {
      handleRouteError(res, error, "Failed to create safety alert");
    }
  });

  app.patch("/api/safety-alerts/:id", requireAdmin, async (req, res) => {
    try {
      const updates = updateAlertSchema.parse(req.body);
      const alert = await storage.updateSafetyAlert(req.params.id, updates);
      broadcastEvent("safety_alert", alert);
      res.json(alert);
    } catch (error) {
      handleRouteError(res, error, "Failed to update safety alert");
    }
  });

  app.delete("/api/safety-alerts/:id", requireAdmin, async (req, res) => {
    try {
      const deleted = await storage.deleteSafetyAlert(req.params.id);
      if (!deleted) {
        return res.status(404).json({ message: "Safety alert not found" });
      }
      broadcastEvent("safety_alert", { id: req.params.id, deleted: true });
      res.json({ success: true });
    } catch (error) {
      handleRouteError(res, error, "Failed to delete safety alert");
    }
  });

  // Spiritual Events endpoints
  app.get("/api/spiritual-events", async (_req, res) => {
    try {
      const events = await storage.getAllSpiritualEvents();
      res.json(events);
    } catch (error) {
      handleRouteError(res, error, "Failed to fetch spiritual events");
    }
  });

  app.post("/api/spiritual-events", requireAdmin, async (req, res) => {
    try {
      const eventData = createEventSchema.parse(req.body);
      const event = await storage.createSpiritualEvent({
        ...eventData,
        dateTime: new Date(eventData.dateTime),
        isLive: eventData.isLive ?? false,
        reminderUserIds: [],
      });
      broadcastEvent("spiritual_event_update", event);
      res.status(201).json(event);
    } catch (error) {
      handleRouteError(res, error, "Failed to create spiritual event");
    }
  });

  app.patch("/api/spiritual-events/:id", requireAdmin, async (req, res) => {
    try {
      const updates = updateEventSchema.parse(req.body);
      const { dateTime, ...rest } = updates;
      const payload = {
        ...rest,
        ...(dateTime ? { dateTime: new Date(dateTime) } : {}),
      };
      const event = await storage.updateSpiritualEvent(req.params.id, payload);
      broadcastEvent("spiritual_event_update", event);
      res.json(event);
    } catch (error) {
      handleRouteError(res, error, "Failed to update spiritual event");
    }
  });

  app.delete("/api/spiritual-events/:id", requireAdmin, async (req, res) => {
    try {
      const deleted = await storage.deleteSpiritualEvent(req.params.id);
      if (!deleted) {
        return res.status(404).json({ message: "Spiritual event not found" });
      }
      broadcastEvent("spiritual_event_update", { id: req.params.id, deleted: true });
      res.json({ success: true });
    } catch (error) {
      handleRouteError(res, error, "Failed to delete spiritual event");
    }
  });

  app.post("/api/spiritual-events/:id/remind", requireAuth, async (req, res) => {
    try {
      const event = await storage.getSpiritualEvent(req.params.id);
      if (!event) {
        return res.status(404).json({ message: "Spiritual event not found" });
      }
      const userId = req.currentUser!.id;
      const existing = event.reminderUserIds ?? [];
      const hasReminder = existing.includes(userId);
      const nextReminders = hasReminder
        ? existing.filter((id) => id !== userId)
        : [...existing, userId];

      const updated = await storage.updateSpiritualEvent(event.id, {
        reminderUserIds: nextReminders,
      });
      res.json({ reminded: !hasReminder, event: updated });
    } catch (error) {
      handleRouteError(res, error, "Failed to toggle event reminder");
    }
  });

  // Lost & Found endpoints
  app.get("/api/lost-found", async (_req, res) => {
    try {
      const cases = await storage.getAllLostFoundCases();
      res.json(cases);
    } catch (error) {
      handleRouteError(res, error, "Failed to fetch lost & found cases");
    }
  });

  app.post("/api/lost-found", requireAuth, async (req, res) => {
    try {
      const caseData = createLostFoundSchema.parse(req.body);
      const case_ = await storage.createLostFoundCase({
        ...caseData,
        reporterId: req.currentUser!.id,
        reportedBy: caseData.reportedBy || req.currentUser?.name || req.currentUser?.email || "Pilgrim",
        lastSeenTime: caseData.lastSeenTime ? new Date(caseData.lastSeenTime) : new Date(),
        status: "active",
        isApproved: false,
      });
      broadcastEvent("lost_found_update", case_);
      res.status(201).json(case_);
    } catch (error) {
      handleRouteError(res, error, "Failed to create lost & found case");
    }
  });

  app.patch("/api/lost-found/:id", requireAuth, async (req, res) => {
    try {
      const updates = updateLostFoundSchema.parse(req.body);
      const existing = await storage.getLostFoundCase(req.params.id);
      if (!existing) {
        return res.status(404).json({ message: "Lost & Found case not found" });
      }

      const isAdmin = req.currentUser?.role === "admin";
      const isReporter = existing.reporterId
        ? existing.reporterId === req.currentUser!.id
        : existing.reportedBy === req.currentUser!.email ||
          Boolean(req.currentUser!.name && existing.reportedBy === req.currentUser!.name);

      if (!isAdmin && !isReporter) {
        return res.status(403).json({
          message: "Only the person who reported this case or an administrator can update it.",
        });
      }

      if (!isAdmin && (updates.isApproved !== undefined || updates.assignedOfficer !== undefined)) {
        return res.status(403).json({ message: "Only administrators can approve or assign officers" });
      }

      const finalUpdates: Record<string, any> = { ...updates };
      if (updates.status === "resolved" || updates.status === "found") {
        finalUpdates.resolvedAt = new Date();
        finalUpdates.resolvedBy = req.currentUser?.email || req.currentUser?.name;
      }

      const case_ = await storage.updateLostFoundCase(req.params.id, finalUpdates);
      broadcastEvent("lost_found_update", case_);
      res.json(case_);
    } catch (error) {
      handleRouteError(res, error, "Failed to update lost & found case");
    }
  });

  app.delete("/api/lost-found/:id", requireAdmin, async (req, res) => {
    try {
      const deleted = await storage.deleteLostFoundCase(req.params.id);
      if (!deleted) {
        return res.status(404).json({ message: "Lost & Found case not found" });
      }
      broadcastEvent("lost_found_update", { id: req.params.id, deleted: true });
      res.json({ success: true });
    } catch (error) {
      handleRouteError(res, error, "Failed to delete lost & found case");
    }
  });

  // Cleanliness Reports endpoints
  app.get("/api/cleanliness-reports", requireAdmin, async (_req, res) => {
    try {
      const reports = await storage.getAllCleanlinessReports();
      res.json(reports);
    } catch (error) {
      handleRouteError(res, error, "Failed to fetch cleanliness reports");
    }
  });

  app.post("/api/cleanliness-reports", async (req, res) => {
    try {
      const reportData = createCleanlinessReportSchema.parse(req.body);
      const report = await storage.createCleanlinessReport({
        ...reportData,
        isResolved: false,
      });
      broadcastEvent("cleanliness_update", report);
      res.status(201).json(report);
    } catch (error) {
      handleRouteError(res, error, "Failed to create cleanliness report");
    }
  });

  app.patch("/api/cleanliness-reports/:id", requireAdmin, async (req, res) => {
    try {
      const updates = updateCleanlinessReportSchema.parse(req.body);
      const payload = {
        ...updates,
        ...(updates.isResolved ? { resolvedAt: new Date() } : {}),
      };
      const report = await storage.updateCleanlinessReport(req.params.id, payload);
      broadcastEvent("cleanliness_update", report);
      res.json(report);
    } catch (error) {
      handleRouteError(res, error, "Failed to update cleanliness report");
    }
  });

  // Crowd Data endpoints
  app.get("/api/crowd-data", async (_req, res) => {
    try {
      let crowd = await storage.getAllCrowdData();
      if (crowd.length === 0) {
        const defaultZones = [
          {
            location: "Mahakal Temple Main Gate",
            latitude: "23.1815",
            longitude: "75.7682",
            crowdCount: 15200,
            densityLevel: "critical" as const,
          },
          {
            location: "Ram Ghat (Shipra River)",
            latitude: "23.1800",
            longitude: "75.7670",
            crowdCount: 9400,
            densityLevel: "high" as const,
          },
          {
            location: "Main Entry Queue Complex",
            latitude: "23.1822",
            longitude: "75.7688",
            crowdCount: 6800,
            densityLevel: "medium" as const,
          },
          {
            location: "Senior Citizens Priority Path",
            latitude: "23.1825",
            longitude: "75.7680",
            crowdCount: 1950,
            densityLevel: "low" as const,
          },
          {
            location: "Harsiddhi Chowk Junction",
            latitude: "23.1810",
            longitude: "75.7662",
            crowdCount: 7300,
            densityLevel: "high" as const,
          },
          {
            location: "Nanakheda Medical & Help Zone",
            latitude: "23.1830",
            longitude: "75.7695",
            crowdCount: 2400,
            densityLevel: "low" as const,
          },
        ];
        crowd = await Promise.all(defaultZones.map((zone) => storage.createCrowdData(zone)));
      }
      res.json(crowd);
    } catch (error) {
      handleRouteError(res, error, "Failed to fetch crowd data");
    }
  });

  app.post("/api/crowd-data", requireAdmin, async (req, res) => {
    try {
      const dataPayload = createCrowdDataSchema.parse(req.body);
      const data = await storage.createCrowdData(dataPayload);
      broadcastEvent("crowd_update", data);
      res.status(201).json(data);
    } catch (error) {
      handleRouteError(res, error, "Failed to create crowd data");
    }
  });

  app.patch("/api/crowd-data/:id", requireAdmin, async (req, res) => {
    try {
      const updates = updateCrowdDataSchema.parse(req.body);
      const updated = await storage.updateCrowdData(req.params.id, updates);
      broadcastEvent("crowd_update", updated);
      res.json(updated);
    } catch (error) {
      handleRouteError(res, error, "Failed to update crowd data");
    }
  });

  app.delete("/api/crowd-data/:id", requireAdmin, async (req, res) => {
    try {
      const deleted = await storage.deleteCrowdData(req.params.id);
      if (!deleted) {
        return res.status(404).json({ message: "Crowd zone not found" });
      }
      broadcastEvent("crowd_update", { id: req.params.id, deleted: true });
      res.json({ success: true });
    } catch (error) {
      handleRouteError(res, error, "Failed to delete crowd zone");
    }
  });

  // Help Booths endpoints
  app.get("/api/help-booths", async (_req, res) => {
    try {
      const booths = await storage.getAllHelpBooths();
      res.json(booths);
    } catch (error) {
      handleRouteError(res, error, "Failed to fetch help booths");
    }
  });

  app.post("/api/help-booths", requireAdmin, async (req, res) => {
    try {
      const boothData = createHelpBoothSchema.parse(req.body);
      const booth = await storage.createHelpBooth({
        ...boothData,
        isActive: boothData.isActive ?? true,
        volunteers: boothData.volunteers || [],
        services: boothData.services || [],
      });
      broadcastEvent("help_booth_update", booth);
      res.status(201).json(booth);
    } catch (error) {
      handleRouteError(res, error, "Failed to create help booth");
    }
  });

  app.patch("/api/help-booths/:id", requireAdmin, async (req, res) => {
    try {
      const updates = updateHelpBoothSchema.parse(req.body);
      const booth = await storage.updateHelpBooth(req.params.id, updates);
      broadcastEvent("help_booth_update", booth);
      res.json(booth);
    } catch (error) {
      handleRouteError(res, error, "Failed to update help booth");
    }
  });

  app.delete("/api/help-booths/:id", requireAdmin, async (req, res) => {
    try {
      const deleted = await storage.deleteHelpBooth(req.params.id);
      if (!deleted) {
        return res.status(404).json({ message: "Help booth not found" });
      }
      broadcastEvent("help_booth_update", { id: req.params.id, deleted: true });
      res.json({ success: true });
    } catch (error) {
      handleRouteError(res, error, "Failed to delete help booth");
    }
  });

  // Chat Messages endpoints
  app.get("/api/chat-messages", async (req, res) => {
    try {
      const { userId } = req.query;
      const messages = await storage.getChatMessages(typeof userId === "string" ? userId : undefined);
      res.json(messages);
    } catch (error) {
      handleRouteError(res, error, "Failed to fetch chat messages");
    }
  });

  app.post("/api/chat-messages", async (req, res) => {
    try {
      const messageData = createChatMessageSchema.parse(req.body);
      const message = await storage.createChatMessage(messageData);
      res.status(201).json(message);
    } catch (error) {
      handleRouteError(res, error, "Failed to create chat message");
    }
  });

  // Dashboard stats endpoint
  app.get("/api/dashboard/stats", async (_req, res) => {
    try {
      const stats = await storage.getDashboardStats();
      res.json(stats);
    } catch (error) {
      handleRouteError(res, error, "Failed to fetch dashboard stats");
    }
  });

  // Emergency broadcast & logging endpoints
  app.post("/api/emergency/broadcast-sms", requireAdmin, async (req, res) => {
    try {
      const { message } = z.object({ message: z.string().min(1) }).parse(req.body);
      const alert = await storage.createSafetyAlert({
        title: "EMERGENCY BROADCAST",
        message,
        alertType: "emergency",
        priority: "critical",
        location: "All Areas",
        isActive: true,
        createdBy: req.currentUser?.name || "Admin Broadcast",
      });
      broadcastEvent("emergency_alert", alert);
      res.json({ success: true, message: "Emergency broadcast sent", alert });
    } catch (error) {
      handleRouteError(res, error, "Failed to broadcast SMS");
    }
  });

  app.post("/api/emergency/activate-evacuation", requireAdmin, async (req, res) => {
    try {
      const existingAlerts = await storage.getAllSafetyAlerts();
      const alreadyActive = existingAlerts.find(
        (a) => a.isActive && a.title === "EVACUATION ALERT",
      );
      if (alreadyActive) {
        broadcastEvent("emergency_alert", alreadyActive);
        return res.json({ success: true, alert: alreadyActive, alreadyActive: true });
      }

      const alert = await storage.createSafetyAlert({
        title: "EVACUATION ALERT",
        message: "Emergency evacuation routes have been activated. Please follow designated green/red exit paths to nearest safe zones.",
        alertType: "emergency",
        priority: "critical",
        location: "All Areas",
        isActive: true,
        createdBy: req.currentUser?.name || "Emergency System",
      });
      broadcastEvent("emergency_alert", alert);
      res.json({ success: true, alert });
    } catch (error) {
      handleRouteError(res, error, "Failed to activate evacuation routes");
    }
  });

  app.post("/api/emergency/deactivate-evacuation", requireAdmin, async (_req, res) => {
    try {
      const existingAlerts = await storage.getAllSafetyAlerts();
      const activeEvacuations = existingAlerts.filter(
        (a) => a.isActive && (a.title === "EVACUATION ALERT" || a.alertType === "emergency"),
      );
      await Promise.all(
        activeEvacuations.map((a) => storage.updateSafetyAlert(a.id, { isActive: false })),
      );
      broadcastEvent("emergency_alert", { evacuationActive: false });
      res.json({ success: true, deactivatedCount: activeEvacuations.length });
    } catch (error) {
      handleRouteError(res, error, "Failed to deactivate evacuation routes");
    }
  });

  app.post("/api/emergency/log-call", async (req, res) => {
    try {
      const payload = EMERGENCY_LOG_SCHEMA.parse(req.body);
      const logged = await storage.createEmergencyCallLog({
        service: payload.service,
        number: payload.number,
        userId: req.session?.userId ?? null,
        userLocation: payload.userLocation ?? null,
      });
      broadcastEvent("emergency_alert", { type: "call_logged", log: logged });
      res.status(201).json({ success: true, message: "Emergency call logged successfully", log: logged });
    } catch (error) {
      handleRouteError(res, error, "Failed to log emergency call");
    }
  });

  app.get("/api/emergency/logs", requireAdmin, async (_req, res) => {
    try {
      const logs = await storage.getAllEmergencyCallLogs();
      res.json(logs);
    } catch (error) {
      handleRouteError(res, error, "Failed to fetch emergency call logs");
    }
  });

  // Crowd reports endpoints
  app.get("/api/crowd-reports", requireAdmin, async (_req, res) => {
    try {
      const reports = await storage.getAllCrowdReports();
      res.json(reports);
    } catch (error) {
      handleRouteError(res, error, "Failed to fetch crowd reports");
    }
  });

  app.post("/api/crowd-reports", async (req, res) => {
    try {
      const reportData = createCrowdReportSchema.parse(req.body);
      const saved = await storage.createCrowdReport(reportData);

      if (reportData.reportType === "overcrowding") {
        const alert = await storage.createSafetyAlert({
          title: "CROWD ALERT",
          message: `Overcrowding reported at ${reportData.location}. Please use alternate routes.`,
          alertType: "crowd",
          priority: reportData.severity === "high" ? "high" : "medium",
          location: reportData.location,
          isActive: true,
          createdBy: "crowd_report_system",
        });
        broadcastEvent("safety_alert", alert);
      }

      broadcastEvent("crowd_update", saved);
      res.status(201).json({ success: true, message: "Crowd report submitted successfully", report: saved });
    } catch (error) {
      handleRouteError(res, error, "Failed to submit crowd report");
    }
  });

  // Assistance requests endpoints
  app.get("/api/assistance-requests", requireAdmin, async (_req, res) => {
    try {
      const requests = await storage.getAllAssistanceRequests();
      res.json(requests);
    } catch (error) {
      handleRouteError(res, error, "Failed to fetch assistance requests");
    }
  });

  app.post("/api/assistance-requests", async (req, res) => {
    try {
      const requestData = createAssistanceSchema.parse(req.body);
      const ticketId = `HELP-${Date.now()}`;
      const saved = await storage.createAssistanceRequest({
        ...requestData,
        ticketId,
        status: "open",
      });

      broadcastEvent("assistance_request", saved);
      res.status(201).json({
        success: true,
        message: "Assistance request submitted successfully",
        ticketId,
        estimatedResponse: "5-10 minutes",
        request: saved,
      });
    } catch (error) {
      handleRouteError(res, error, "Failed to submit assistance request");
    }
  });

  app.patch("/api/assistance-requests/:id", requireAdmin, async (req, res) => {
    try {
      const schema = z.object({
        status: z.enum(["open", "assigned", "resolved"]).optional(),
        assignedVolunteer: z.string().nullable().optional(),
      });
      const updates = schema.parse(req.body);
      const payload = {
        ...updates,
        ...(updates.status === "resolved" ? { resolvedAt: new Date() } : {}),
      };
      const updated = await storage.updateAssistanceRequest(req.params.id, payload);
      broadcastEvent("assistance_request", updated);
      res.json(updated);
    } catch (error) {
      handleRouteError(res, error, "Failed to update assistance request");
    }
  });

  // Gemini AI Assistant endpoint (cached live context + non-blocking chat log save for fast replies)
  let cachedLiveContext: {
    expiresAt: number;
    crowdSummary: string;
    alertsSummary: string;
    eventsSummary: string;
  } | null = null;

  app.post("/api/chat/ask", async (req, res) => {
    try {
      const { message, userId, language, history } = req.body;
      if (!message || typeof message !== "string" || !message.trim()) {
        return res.status(400).json({ error: "Message is required" });
      }

      const lang = typeof language === "string" ? language : "en";
      const now = Date.now();
      if (!cachedLiveContext || now > cachedLiveContext.expiresAt) {
        const [crowdZones, alerts, events] = await Promise.all([
          storage.getAllCrowdData().catch(() => []),
          storage.getAllSafetyAlerts().catch(() => []),
          storage.getAllSpiritualEvents().catch(() => []),
        ]);

        cachedLiveContext = {
          expiresAt: now + 30_000,
          crowdSummary: crowdZones
            .slice(0, 6)
            .map((c) => `${c.location}: ${c.crowdCount} (${c.densityLevel})`)
            .join("; "),
          alertsSummary: alerts
            .filter((a) => a.isActive)
            .slice(0, 5)
            .map((a) => `${a.title} (${a.priority}) - ${a.message}`)
            .join("; "),
          eventsSummary: events
            .slice(0, 5)
            .map((e) => `${e.name} at ${e.location}`)
            .join("; "),
        };
      }

      const aiReply = await generateGeminiChatReply({
        message,
        language: lang,
        history: Array.isArray(history) ? history : [],
        liveContext: {
          crowdSummary: cachedLiveContext.crowdSummary,
          alertsSummary: cachedLiveContext.alertsSummary,
          eventsSummary: cachedLiveContext.eventsSummary,
        },
      });

      res.json({
        response: aiReply.text,
        model: aiReply.model,
        timestamp: new Date().toISOString(),
        type: "gemini_ai",
      });

      void storage
        .createChatMessage({
          userId: userId || req.session?.userId || "anonymous",
          message,
          response: aiReply.text,
          language: lang,
        })
        .catch((err) => console.error("Failed to save chat history:", err));
    } catch (error: any) {
      console.error("Gemini chatbot error:", error);
      res.status(503).json({
        error: error?.message || "Gemini AI is temporarily unavailable. Please try again shortly.",
      });
    }
  });

  const httpServer = createServer(app);
  setupWebSocketServer(httpServer);
  return httpServer;
}
