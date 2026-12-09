import { sql } from "drizzle-orm";
import { pgTable, text, varchar, timestamp, integer, boolean, json } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  email: text("email").notNull().unique(),
  password: text("password").notNull(),
  name: text("name").notNull(),
  phone: text("phone"),
  aadhaarNumber: text("aadhaar_number"),
  emergencyContact: text("emergency_contact"),
  age: integer("age"),
  bloodGroup: text("blood_group"),
  guardianContact: text("guardian_contact"),
  qrId: text("qr_id").unique(),
  isVerified: boolean("is_verified").default(false),
  isBlocked: boolean("is_blocked").default(false),
  role: text("role").default("user"), // user, admin
  currentLocation: text("current_location"),
  savedRoutes: json("saved_routes").$type<string[]>().default([]),
  language: text("language").default("en"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const lostAndFound = pgTable("lost_and_found", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  caseNumber: text("case_number"),
  type: text("type").notNull(), // missing_person, missing_item, found_person, found_item
  name: text("name"),
  category: text("category"),
  priority: text("priority").default("medium"),
  reporterId: text("reporter_id"),
  reportedBy: text("reported_by").notNull(),
  contactPhone: text("contact_phone").notNull(),
  description: text("description").notNull(),
  lastSeenLocation: text("last_seen_location"),
  lastSeenTime: timestamp("last_seen_time"),
  status: text("status").default("active"), // active, found, resolved, closed
  isApproved: boolean("is_approved").default(false),
  assignedOfficer: text("assigned_officer"),
  resolvedBy: text("resolved_by"),
  createdAt: timestamp("created_at").defaultNow(),
  resolvedAt: timestamp("resolved_at"),
});

export const safetyAlerts = pgTable("safety_alerts", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  title: text("title").notNull(),
  message: text("message").notNull(),
  alertType: text("alert_type").notNull(), // crowd, emergency, weather, route
  priority: text("priority").notNull(), // low, medium, high, critical
  location: text("location"),
  isActive: boolean("is_active").default(true),
  createdBy: text("created_by").notNull(),
  createdAt: timestamp("created_at").defaultNow(),
  expiresAt: timestamp("expires_at"),
});

export const spiritualEvents = pgTable("spiritual_events", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull(),
  description: text("description"),
  location: text("location").notNull(),
  dateTime: timestamp("date_time").notNull(),
  duration: integer("duration"), // in minutes
  isLive: boolean("is_live").default(false),
  liveStreamUrl: text("live_stream_url"),
  reminderUserIds: json("reminder_user_ids").$type<string[]>().default([]),
  createdAt: timestamp("created_at").defaultNow(),
});

export const cleanlinessReports = pgTable("cleanliness_reports", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  location: text("location").notNull(),
  facilityType: text("facility_type").notNull(), // toilet, ghat, general
  rating: integer("rating").notNull(), // 1-5
  feedback: text("feedback"),
  reportedBy: text("reported_by").notNull(),
  isResolved: boolean("is_resolved").default(false),
  assignedStaff: text("assigned_staff"),
  createdAt: timestamp("created_at").defaultNow(),
  resolvedAt: timestamp("resolved_at"),
});

export const crowdData = pgTable("crowd_data", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  location: text("location").notNull(),
  latitude: text("latitude").notNull(),
  longitude: text("longitude").notNull(),
  crowdCount: integer("crowd_count").notNull(),
  densityLevel: text("density_level").notNull(), // low, medium, high, critical
  timestamp: timestamp("timestamp").defaultNow(),
});

export const helpBooths = pgTable("help_booths", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull(),
  location: text("location").notNull(),
  latitude: text("latitude").notNull(),
  longitude: text("longitude").notNull(),
  volunteers: json("volunteers").$type<string[]>().default([]),
  isActive: boolean("is_active").default(true),
  contactNumber: text("contact_number"),
  services: json("services").$type<string[]>().default([]),
});

export const chatMessages = pgTable("chat_messages", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: text("user_id"),
  message: text("message").notNull(),
  response: text("response"),
  language: text("language").default("en"),
  sessionId: text("session_id"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const contactSubmissions = pgTable("contact_submissions", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull(),
  email: text("email").notNull(),
  phone: text("phone"),
  subject: text("subject").notNull(),
  message: text("message").notNull(),
  category: text("category").default("general"),
  status: text("status").default("new"), // new, reviewed, resolved
  createdAt: timestamp("created_at").defaultNow(),
});

export const crowdReports = pgTable("crowd_reports", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  location: text("location").notNull(),
  reportType: text("report_type").notNull(), // overcrowding, bottleneck, safety_hazard
  severity: text("severity").default("medium"), // low, medium, high
  description: text("description"),
  reportedBy: text("reported_by").default("Anonymous"),
  userLocation: json("user_location").$type<{ lat: number; lng: number } | null>().default(null),
  createdAt: timestamp("created_at").defaultNow(),
});

export const assistanceRequests = pgTable("assistance_requests", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  ticketId: text("ticket_id").notNull(),
  requestType: text("request_type").notNull(),
  location: text("location").notNull(),
  description: text("description"),
  urgency: text("urgency").default("medium"),
  status: text("status").default("open"), // open, assigned, resolved
  contactPhone: text("contact_phone"),
  reportedBy: text("reported_by").default("Anonymous"),
  userLocation: json("user_location").$type<{ lat: number; lng: number } | null>().default(null),
  assignedVolunteer: text("assigned_volunteer"),
  createdAt: timestamp("created_at").defaultNow(),
  resolvedAt: timestamp("resolved_at"),
});

export const emergencyCallLogs = pgTable("emergency_call_logs", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  service: text("service").notNull(),
  number: text("number").notNull(),
  userId: text("user_id"),
  userLocation: json("user_location").$type<{ lat: number; lng: number } | null>().default(null),
  createdAt: timestamp("created_at").defaultNow(),
});

// Insert schemas
export const insertUserSchema = createInsertSchema(users).omit({
  id: true,
  createdAt: true,
  qrId: true,
});

export const insertLostAndFoundSchema = createInsertSchema(lostAndFound).omit({
  id: true,
  createdAt: true,
  resolvedAt: true,
});

export const insertSafetyAlertSchema = createInsertSchema(safetyAlerts).omit({
  id: true,
  createdAt: true,
});

export const insertSpiritualEventSchema = createInsertSchema(spiritualEvents).omit({
  id: true,
  createdAt: true,
});

export const insertCleanlinessReportSchema = createInsertSchema(cleanlinessReports).omit({
  id: true,
  createdAt: true,
  resolvedAt: true,
});

export const insertCrowdDataSchema = createInsertSchema(crowdData).omit({
  id: true,
  timestamp: true,
});

export const insertHelpBoothSchema = createInsertSchema(helpBooths).omit({
  id: true,
});

export const insertChatMessageSchema = createInsertSchema(chatMessages).omit({
  id: true,
  createdAt: true,
});

export const insertContactSubmissionSchema = createInsertSchema(contactSubmissions).omit({
  id: true,
  createdAt: true,
});

export const insertCrowdReportSchema = createInsertSchema(crowdReports).omit({
  id: true,
  createdAt: true,
});

export const insertAssistanceRequestSchema = createInsertSchema(assistanceRequests).omit({
  id: true,
  createdAt: true,
  resolvedAt: true,
});

export const insertEmergencyCallLogSchema = createInsertSchema(emergencyCallLogs).omit({
  id: true,
  createdAt: true,
});

// Types
export type User = typeof users.$inferSelect;
export type PublicUser = Omit<User, "password">;
export type InsertUser = Omit<typeof users.$inferInsert, "id" | "createdAt" | "qrId">;

export type LostAndFound = typeof lostAndFound.$inferSelect;
export type InsertLostAndFound = Omit<typeof lostAndFound.$inferInsert, "id" | "createdAt" | "resolvedAt">;

export type SafetyAlert = typeof safetyAlerts.$inferSelect;
export type InsertSafetyAlert = Omit<typeof safetyAlerts.$inferInsert, "id" | "createdAt">;

export type SpiritualEvent = typeof spiritualEvents.$inferSelect;
export type InsertSpiritualEvent = Omit<typeof spiritualEvents.$inferInsert, "id" | "createdAt">;

export type CleanlinessReport = typeof cleanlinessReports.$inferSelect;
export type InsertCleanlinessReport = Omit<typeof cleanlinessReports.$inferInsert, "id" | "createdAt" | "resolvedAt">;

export type CrowdData = typeof crowdData.$inferSelect;
export type InsertCrowdData = Omit<typeof crowdData.$inferInsert, "id" | "timestamp">;

export type HelpBooth = typeof helpBooths.$inferSelect;
export type InsertHelpBooth = Omit<typeof helpBooths.$inferInsert, "id">;

export type ChatMessage = typeof chatMessages.$inferSelect;
export type InsertChatMessage = Omit<typeof chatMessages.$inferInsert, "id" | "createdAt">;

export type ContactSubmission = typeof contactSubmissions.$inferSelect;
export type InsertContactSubmission = Omit<typeof contactSubmissions.$inferInsert, "id" | "createdAt">;

export type CrowdReport = typeof crowdReports.$inferSelect;
export type InsertCrowdReport = Omit<typeof crowdReports.$inferInsert, "id" | "createdAt">;

export type AssistanceRequest = typeof assistanceRequests.$inferSelect;
export type InsertAssistanceRequest = Omit<typeof assistanceRequests.$inferInsert, "id" | "createdAt" | "resolvedAt">;

export type EmergencyCallLog = typeof emergencyCallLogs.$inferSelect;
export type InsertEmergencyCallLog = Omit<typeof emergencyCallLogs.$inferInsert, "id" | "createdAt">;
