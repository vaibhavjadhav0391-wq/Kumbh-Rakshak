import fs from "fs";
import path from "path";
import { randomUUID } from "crypto";
import { desc, eq } from "drizzle-orm";
import {
  users,
  safetyAlerts,
  spiritualEvents,
  lostAndFound,
  cleanlinessReports,
  crowdData,
  helpBooths,
  chatMessages,
  contactSubmissions,
  crowdReports,
  assistanceRequests,
  emergencyCallLogs,
  type User,
  type InsertUser,
  type LostAndFound,
  type InsertLostAndFound,
  type SafetyAlert,
  type InsertSafetyAlert,
  type SpiritualEvent,
  type InsertSpiritualEvent,
  type CleanlinessReport,
  type InsertCleanlinessReport,
  type CrowdData,
  type InsertCrowdData,
  type HelpBooth,
  type InsertHelpBooth,
  type ChatMessage,
  type InsertChatMessage,
  type ContactSubmission,
  type InsertContactSubmission,
  type CrowdReport,
  type InsertCrowdReport,
  type AssistanceRequest,
  type InsertAssistanceRequest,
  type EmergencyCallLog,
  type InsertEmergencyCallLog,
} from "@shared/schema";
import { db } from "./db";
import { generateQrId } from "./password";

export interface DashboardStats {
  totalUsers: number;
  activePilgrims: number;
  lostFoundCases: number;
  activeAlerts: number;
}

export interface IStorage {
  // User management
  getUser(id: string): Promise<User | undefined>;
  getUserByEmail(email: string): Promise<User | undefined>;
  getUserByQrId(qrId: string): Promise<User | undefined>;
  getAllUsers(): Promise<User[]>;
  createUser(user: InsertUser, customQrId?: string): Promise<User>;
  updateUser(id: string, updates: Partial<User>): Promise<User>;
  deleteUser(id: string): Promise<boolean>;

  // Safety Alerts
  getAllSafetyAlerts(): Promise<SafetyAlert[]>;
  createSafetyAlert(alert: InsertSafetyAlert): Promise<SafetyAlert>;
  updateSafetyAlert(id: string, updates: Partial<SafetyAlert>): Promise<SafetyAlert>;
  deleteSafetyAlert(id: string): Promise<boolean>;

  // Spiritual Events
  getAllSpiritualEvents(): Promise<SpiritualEvent[]>;
  getSpiritualEvent(id: string): Promise<SpiritualEvent | undefined>;
  createSpiritualEvent(event: InsertSpiritualEvent): Promise<SpiritualEvent>;
  updateSpiritualEvent(id: string, updates: Partial<SpiritualEvent>): Promise<SpiritualEvent>;
  deleteSpiritualEvent(id: string): Promise<boolean>;

  // Lost & Found
  getAllLostFoundCases(): Promise<LostAndFound[]>;
  getLostFoundCase(id: string): Promise<LostAndFound | undefined>;
  createLostFoundCase(case_: InsertLostAndFound): Promise<LostAndFound>;
  updateLostFoundCase(id: string, updates: Partial<LostAndFound>): Promise<LostAndFound>;
  deleteLostFoundCase(id: string): Promise<boolean>;

  // Cleanliness Reports
  getAllCleanlinessReports(): Promise<CleanlinessReport[]>;
  createCleanlinessReport(report: InsertCleanlinessReport): Promise<CleanlinessReport>;
  updateCleanlinessReport(id: string, updates: Partial<CleanlinessReport>): Promise<CleanlinessReport>;

  // Crowd Data
  getAllCrowdData(): Promise<CrowdData[]>;
  createCrowdData(data: InsertCrowdData): Promise<CrowdData>;
  updateCrowdData(id: string, updates: Partial<CrowdData>): Promise<CrowdData>;
  deleteCrowdData(id: string): Promise<boolean>;

  // Help Booths
  getAllHelpBooths(): Promise<HelpBooth[]>;
  createHelpBooth(booth: InsertHelpBooth): Promise<HelpBooth>;
  updateHelpBooth(id: string, updates: Partial<HelpBooth>): Promise<HelpBooth>;
  deleteHelpBooth(id: string): Promise<boolean>;

  // Chat Messages
  getChatMessages(userId?: string): Promise<ChatMessage[]>;
  createChatMessage(message: InsertChatMessage): Promise<ChatMessage>;

  // Contact Submissions
  getAllContactSubmissions(): Promise<ContactSubmission[]>;
  createContactSubmission(submission: InsertContactSubmission): Promise<ContactSubmission>;
  updateContactSubmission(id: string, updates: Partial<ContactSubmission>): Promise<ContactSubmission>;

  // Crowd Reports
  getAllCrowdReports(): Promise<CrowdReport[]>;
  createCrowdReport(report: InsertCrowdReport): Promise<CrowdReport>;

  // Assistance Requests
  getAllAssistanceRequests(): Promise<AssistanceRequest[]>;
  createAssistanceRequest(request: InsertAssistanceRequest): Promise<AssistanceRequest>;
  updateAssistanceRequest(id: string, updates: Partial<AssistanceRequest>): Promise<AssistanceRequest>;

  // Emergency Call Logs
  getAllEmergencyCallLogs(): Promise<EmergencyCallLog[]>;
  createEmergencyCallLog(log: InsertEmergencyCallLog): Promise<EmergencyCallLog>;

  // Dashboard Stats
  getDashboardStats(): Promise<DashboardStats>;
}

interface PersistedFileData {
  users: User[];
  safetyAlerts: SafetyAlert[];
  spiritualEvents: SpiritualEvent[];
  lostFoundCases: LostAndFound[];
  cleanlinessReports: CleanlinessReport[];
  crowdData: CrowdData[];
  helpBooths: HelpBooth[];
  chatMessages: ChatMessage[];
  contactSubmissions: ContactSubmission[];
  crowdReports: CrowdReport[];
  assistanceRequests: AssistanceRequest[];
  emergencyCallLogs: EmergencyCallLog[];
}

const DATE_FIELDS = new Set([
  "createdAt",
  "resolvedAt",
  "expiresAt",
  "dateTime",
  "timestamp",
  "lastSeenTime",
]);

function reviveDates<T extends Record<string, any>>(rows: T[] | undefined): T[] {
  if (!Array.isArray(rows)) return [];
  return rows.map((row) => {
    const copy: Record<string, any> = { ...row };
    for (const key of Object.keys(copy)) {
      if (DATE_FIELDS.has(key) && typeof copy[key] === "string") {
        copy[key] = new Date(copy[key]);
      }
    }
    return copy as T;
  });
}

/**
 * Local JSON-file-backed storage used when DATABASE_URL is not configured.
 * Provides full persistence across restarts without requiring external services.
 */
export class FileStorage implements IStorage {
  private filePath: string;
  private users: Map<string, User> = new Map();
  private safetyAlerts: Map<string, SafetyAlert> = new Map();
  private spiritualEvents: Map<string, SpiritualEvent> = new Map();
  private lostFoundCases: Map<string, LostAndFound> = new Map();
  private cleanlinessReports: Map<string, CleanlinessReport> = new Map();
  private crowdData: Map<string, CrowdData> = new Map();
  private helpBooths: Map<string, HelpBooth> = new Map();
  private chatMessages: Map<string, ChatMessage> = new Map();
  private contactSubmissions: Map<string, ContactSubmission> = new Map();
  private crowdReports: Map<string, CrowdReport> = new Map();
  private assistanceRequests: Map<string, AssistanceRequest> = new Map();
  private emergencyCallLogs: Map<string, EmergencyCallLog> = new Map();

  constructor(filePath: string) {
    this.filePath = filePath;
    this.loadFromDisk();
  }

  private loadFromDisk() {
    if (!fs.existsSync(this.filePath)) {
      return;
    }

    try {
      const raw = fs.readFileSync(this.filePath, "utf-8");
      const parsed = JSON.parse(raw) as Partial<PersistedFileData>;
      reviveDates(parsed.users).forEach((item) => this.users.set(item.id, item));
      reviveDates(parsed.safetyAlerts).forEach((item) => this.safetyAlerts.set(item.id, item));
      reviveDates(parsed.spiritualEvents).forEach((item) => this.spiritualEvents.set(item.id, item));
      reviveDates(parsed.lostFoundCases).forEach((item) => this.lostFoundCases.set(item.id, item));
      reviveDates(parsed.cleanlinessReports).forEach((item) => this.cleanlinessReports.set(item.id, item));
      reviveDates(parsed.crowdData).forEach((item) => this.crowdData.set(item.id, item));
      reviveDates(parsed.helpBooths).forEach((item) => this.helpBooths.set(item.id, item));
      reviveDates(parsed.chatMessages).forEach((item) => this.chatMessages.set(item.id, item));
      reviveDates(parsed.contactSubmissions).forEach((item) => this.contactSubmissions.set(item.id, item));
      reviveDates(parsed.crowdReports).forEach((item) => this.crowdReports.set(item.id, item));
      reviveDates(parsed.assistanceRequests).forEach((item) => this.assistanceRequests.set(item.id, item));
      reviveDates(parsed.emergencyCallLogs).forEach((item) => this.emergencyCallLogs.set(item.id, item));
    } catch (error) {
      console.error("Failed to read local storage file, starting fresh:", error);
    }
  }

  private saveToDisk() {
    const dir = path.dirname(this.filePath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    const payload: PersistedFileData = {
      users: Array.from(this.users.values()),
      safetyAlerts: Array.from(this.safetyAlerts.values()),
      spiritualEvents: Array.from(this.spiritualEvents.values()),
      lostFoundCases: Array.from(this.lostFoundCases.values()),
      cleanlinessReports: Array.from(this.cleanlinessReports.values()),
      crowdData: Array.from(this.crowdData.values()),
      helpBooths: Array.from(this.helpBooths.values()),
      chatMessages: Array.from(this.chatMessages.values()),
      contactSubmissions: Array.from(this.contactSubmissions.values()),
      crowdReports: Array.from(this.crowdReports.values()),
      assistanceRequests: Array.from(this.assistanceRequests.values()),
      emergencyCallLogs: Array.from(this.emergencyCallLogs.values()),
    };
    const tempPath = `${this.filePath}.tmp`;
    fs.writeFileSync(tempPath, JSON.stringify(payload, null, 2), "utf-8");
    fs.renameSync(tempPath, this.filePath);
  }

  async getUser(id: string): Promise<User | undefined> {
    return this.users.get(id);
  }

  async getUserByEmail(email: string): Promise<User | undefined> {
    const target = email.trim().toLowerCase();
    return Array.from(this.users.values()).find((u) => u.email.toLowerCase() === target);
  }

  async getUserByQrId(qrId: string): Promise<User | undefined> {
    return Array.from(this.users.values()).find((u) => u.qrId === qrId);
  }

  async getAllUsers(): Promise<User[]> {
    return Array.from(this.users.values());
  }

  async createUser(insertUser: InsertUser, customQrId?: string): Promise<User> {
    const id = randomUUID();
    const user: User = {
      id,
      email: insertUser.email.trim().toLowerCase(),
      password: insertUser.password,
      name: insertUser.name,
      phone: insertUser.phone ?? null,
      aadhaarNumber: insertUser.aadhaarNumber ?? null,
      emergencyContact: insertUser.emergencyContact ?? null,
      age: insertUser.age ?? null,
      bloodGroup: insertUser.bloodGroup ?? null,
      guardianContact: insertUser.guardianContact ?? null,
      qrId: customQrId ?? generateQrId(),
      isVerified: insertUser.isVerified ?? false,
      isBlocked: insertUser.isBlocked ?? false,
      role: insertUser.role ?? "user",
      currentLocation: insertUser.currentLocation ?? null,
      savedRoutes: (insertUser.savedRoutes ?? []) as string[],
      language: insertUser.language ?? "en",
      createdAt: new Date(),
    };
    this.users.set(id, user);
    this.saveToDisk();
    return user;
  }

  async updateUser(id: string, updates: Partial<User>): Promise<User> {
    const user = this.users.get(id);
    if (!user) throw new Error("User not found");
    const updatedUser: User = { ...user, ...updates };
    this.users.set(id, updatedUser);
    this.saveToDisk();
    return updatedUser;
  }

  async deleteUser(id: string): Promise<boolean> {
    const deleted = this.users.delete(id);
    if (deleted) this.saveToDisk();
    return deleted;
  }

  async getAllSafetyAlerts(): Promise<SafetyAlert[]> {
    return Array.from(this.safetyAlerts.values()).sort(
      (a, b) => new Date(b.createdAt ?? 0).getTime() - new Date(a.createdAt ?? 0).getTime(),
    );
  }

  async createSafetyAlert(insertAlert: InsertSafetyAlert): Promise<SafetyAlert> {
    const id = randomUUID();
    const alert: SafetyAlert = {
      id,
      title: insertAlert.title,
      message: insertAlert.message,
      alertType: insertAlert.alertType,
      priority: insertAlert.priority,
      location: insertAlert.location ?? null,
      isActive: insertAlert.isActive ?? true,
      createdBy: insertAlert.createdBy,
      createdAt: new Date(),
      expiresAt: insertAlert.expiresAt ?? null,
    };
    this.safetyAlerts.set(id, alert);
    this.saveToDisk();
    return alert;
  }

  async updateSafetyAlert(id: string, updates: Partial<SafetyAlert>): Promise<SafetyAlert> {
    const alert = this.safetyAlerts.get(id);
    if (!alert) throw new Error("Safety alert not found");
    const updatedAlert = { ...alert, ...updates };
    this.safetyAlerts.set(id, updatedAlert);
    this.saveToDisk();
    return updatedAlert;
  }

  async deleteSafetyAlert(id: string): Promise<boolean> {
    const deleted = this.safetyAlerts.delete(id);
    if (deleted) this.saveToDisk();
    return deleted;
  }

  async getAllSpiritualEvents(): Promise<SpiritualEvent[]> {
    return Array.from(this.spiritualEvents.values()).sort(
      (a, b) => new Date(a.dateTime).getTime() - new Date(b.dateTime).getTime(),
    );
  }

  async getSpiritualEvent(id: string): Promise<SpiritualEvent | undefined> {
    return this.spiritualEvents.get(id);
  }

  async createSpiritualEvent(insertEvent: InsertSpiritualEvent): Promise<SpiritualEvent> {
    const id = randomUUID();
    const event: SpiritualEvent = {
      id,
      name: insertEvent.name,
      description: insertEvent.description ?? null,
      location: insertEvent.location,
      dateTime: insertEvent.dateTime,
      duration: insertEvent.duration ?? null,
      isLive: insertEvent.isLive ?? false,
      liveStreamUrl: insertEvent.liveStreamUrl ?? null,
      reminderUserIds: (insertEvent.reminderUserIds ?? []) as string[],
      createdAt: new Date(),
    };
    this.spiritualEvents.set(id, event);
    this.saveToDisk();
    return event;
  }

  async updateSpiritualEvent(id: string, updates: Partial<SpiritualEvent>): Promise<SpiritualEvent> {
    const event = this.spiritualEvents.get(id);
    if (!event) throw new Error("Spiritual event not found");
    const updatedEvent = { ...event, ...updates };
    this.spiritualEvents.set(id, updatedEvent);
    this.saveToDisk();
    return updatedEvent;
  }

  async deleteSpiritualEvent(id: string): Promise<boolean> {
    const deleted = this.spiritualEvents.delete(id);
    if (deleted) this.saveToDisk();
    return deleted;
  }

  async getAllLostFoundCases(): Promise<LostAndFound[]> {
    return Array.from(this.lostFoundCases.values()).sort(
      (a, b) => new Date(b.createdAt ?? 0).getTime() - new Date(a.createdAt ?? 0).getTime(),
    );
  }

  async getLostFoundCase(id: string): Promise<LostAndFound | undefined> {
    return this.lostFoundCases.get(id);
  }

  async createLostFoundCase(insertCase: InsertLostAndFound): Promise<LostAndFound> {
    const id = randomUUID();
    const case_: LostAndFound = {
      id,
      caseNumber: insertCase.caseNumber ?? `LF-${new Date().getFullYear()}-${Date.now().toString().slice(-6)}`,
      type: insertCase.type,
      name: insertCase.name ?? null,
      category: insertCase.category ?? null,
      priority: insertCase.priority ?? "medium",
      reporterId: insertCase.reporterId ?? null,
      reportedBy: insertCase.reportedBy,
      contactPhone: insertCase.contactPhone,
      description: insertCase.description,
      lastSeenLocation: insertCase.lastSeenLocation ?? null,
      lastSeenTime: insertCase.lastSeenTime ?? new Date(),
      status: insertCase.status ?? "active",
      isApproved: insertCase.isApproved ?? false,
      assignedOfficer: insertCase.assignedOfficer ?? null,
      resolvedBy: insertCase.resolvedBy ?? null,
      createdAt: new Date(),
      resolvedAt: null,
    };
    this.lostFoundCases.set(id, case_);
    this.saveToDisk();
    return case_;
  }

  async updateLostFoundCase(id: string, updates: Partial<LostAndFound>): Promise<LostAndFound> {
    const case_ = this.lostFoundCases.get(id);
    if (!case_) throw new Error("Lost & Found case not found");
    const updatedCase = { ...case_, ...updates };
    this.lostFoundCases.set(id, updatedCase);
    this.saveToDisk();
    return updatedCase;
  }

  async deleteLostFoundCase(id: string): Promise<boolean> {
    const deleted = this.lostFoundCases.delete(id);
    if (deleted) this.saveToDisk();
    return deleted;
  }

  async getAllCleanlinessReports(): Promise<CleanlinessReport[]> {
    return Array.from(this.cleanlinessReports.values()).sort(
      (a, b) => new Date(b.createdAt ?? 0).getTime() - new Date(a.createdAt ?? 0).getTime(),
    );
  }

  async createCleanlinessReport(insertReport: InsertCleanlinessReport): Promise<CleanlinessReport> {
    const id = randomUUID();
    const report: CleanlinessReport = {
      id,
      location: insertReport.location,
      facilityType: insertReport.facilityType,
      rating: insertReport.rating,
      feedback: insertReport.feedback ?? null,
      reportedBy: insertReport.reportedBy,
      isResolved: insertReport.isResolved ?? false,
      assignedStaff: insertReport.assignedStaff ?? null,
      createdAt: new Date(),
      resolvedAt: null,
    };
    this.cleanlinessReports.set(id, report);
    this.saveToDisk();
    return report;
  }

  async updateCleanlinessReport(id: string, updates: Partial<CleanlinessReport>): Promise<CleanlinessReport> {
    const report = this.cleanlinessReports.get(id);
    if (!report) throw new Error("Cleanliness report not found");
    const updatedReport = { ...report, ...updates };
    this.cleanlinessReports.set(id, updatedReport);
    this.saveToDisk();
    return updatedReport;
  }

  async getAllCrowdData(): Promise<CrowdData[]> {
    return Array.from(this.crowdData.values());
  }

  async createCrowdData(insertData: InsertCrowdData): Promise<CrowdData> {
    const id = randomUUID();
    const data: CrowdData = {
      id,
      location: insertData.location,
      latitude: insertData.latitude,
      longitude: insertData.longitude,
      crowdCount: insertData.crowdCount,
      densityLevel: insertData.densityLevel,
      timestamp: new Date(),
    };
    this.crowdData.set(id, data);
    this.saveToDisk();
    return data;
  }

  async updateCrowdData(id: string, updates: Partial<CrowdData>): Promise<CrowdData> {
    const existing = this.crowdData.get(id);
    if (!existing) throw new Error("Crowd zone not found");
    const updated: CrowdData = { ...existing, ...updates, timestamp: new Date() };
    this.crowdData.set(id, updated);
    this.saveToDisk();
    return updated;
  }

  async deleteCrowdData(id: string): Promise<boolean> {
    const deleted = this.crowdData.delete(id);
    if (deleted) this.saveToDisk();
    return deleted;
  }

  async getAllHelpBooths(): Promise<HelpBooth[]> {
    return Array.from(this.helpBooths.values());
  }

  async createHelpBooth(insertBooth: InsertHelpBooth): Promise<HelpBooth> {
    const id = randomUUID();
    const booth: HelpBooth = {
      id,
      name: insertBooth.name,
      location: insertBooth.location,
      latitude: insertBooth.latitude,
      longitude: insertBooth.longitude,
      volunteers: (insertBooth.volunteers ?? []) as string[],
      isActive: insertBooth.isActive ?? true,
      contactNumber: insertBooth.contactNumber ?? null,
      services: (insertBooth.services ?? []) as string[],
    };
    this.helpBooths.set(id, booth);
    this.saveToDisk();
    return booth;
  }

  async updateHelpBooth(id: string, updates: Partial<HelpBooth>): Promise<HelpBooth> {
    const booth = this.helpBooths.get(id);
    if (!booth) throw new Error("Help booth not found");
    const updatedBooth = { ...booth, ...updates };
    this.helpBooths.set(id, updatedBooth);
    this.saveToDisk();
    return updatedBooth;
  }

  async deleteHelpBooth(id: string): Promise<boolean> {
    const deleted = this.helpBooths.delete(id);
    if (deleted) this.saveToDisk();
    return deleted;
  }

  async getChatMessages(userId?: string): Promise<ChatMessage[]> {
    const messages = Array.from(this.chatMessages.values());
    if (userId) {
      return messages.filter((msg) => msg.userId === userId);
    }
    return messages;
  }

  async createChatMessage(insertMessage: InsertChatMessage): Promise<ChatMessage> {
    const id = randomUUID();
    const message: ChatMessage = {
      id,
      userId: insertMessage.userId ?? null,
      message: insertMessage.message,
      response: insertMessage.response ?? null,
      language: insertMessage.language ?? "en",
      sessionId: insertMessage.sessionId ?? null,
      createdAt: new Date(),
    };
    this.chatMessages.set(id, message);
    this.saveToDisk();
    return message;
  }

  async getAllContactSubmissions(): Promise<ContactSubmission[]> {
    return Array.from(this.contactSubmissions.values()).sort(
      (a, b) => new Date(b.createdAt ?? 0).getTime() - new Date(a.createdAt ?? 0).getTime(),
    );
  }

  async createContactSubmission(submission: InsertContactSubmission): Promise<ContactSubmission> {
    const id = randomUUID();
    const record: ContactSubmission = {
      id,
      name: submission.name,
      email: submission.email,
      phone: submission.phone ?? null,
      subject: submission.subject,
      message: submission.message,
      category: submission.category ?? "general",
      status: submission.status ?? "new",
      createdAt: new Date(),
    };
    this.contactSubmissions.set(id, record);
    this.saveToDisk();
    return record;
  }

  async updateContactSubmission(id: string, updates: Partial<ContactSubmission>): Promise<ContactSubmission> {
    const existing = this.contactSubmissions.get(id);
    if (!existing) throw new Error("Contact submission not found");
    const updated = { ...existing, ...updates };
    this.contactSubmissions.set(id, updated);
    this.saveToDisk();
    return updated;
  }

  async getAllCrowdReports(): Promise<CrowdReport[]> {
    return Array.from(this.crowdReports.values()).sort(
      (a, b) => new Date(b.createdAt ?? 0).getTime() - new Date(a.createdAt ?? 0).getTime(),
    );
  }

  async createCrowdReport(report: InsertCrowdReport): Promise<CrowdReport> {
    const id = randomUUID();
    const record: CrowdReport = {
      id,
      location: report.location,
      reportType: report.reportType,
      severity: report.severity ?? "medium",
      description: report.description ?? null,
      reportedBy: report.reportedBy ?? "Anonymous",
      userLocation: report.userLocation ?? null,
      createdAt: new Date(),
    };
    this.crowdReports.set(id, record);
    this.saveToDisk();
    return record;
  }

  async getAllAssistanceRequests(): Promise<AssistanceRequest[]> {
    return Array.from(this.assistanceRequests.values()).sort(
      (a, b) => new Date(b.createdAt ?? 0).getTime() - new Date(a.createdAt ?? 0).getTime(),
    );
  }

  async createAssistanceRequest(request: InsertAssistanceRequest): Promise<AssistanceRequest> {
    const id = randomUUID();
    const record: AssistanceRequest = {
      id,
      ticketId: request.ticketId,
      requestType: request.requestType,
      location: request.location,
      description: request.description ?? null,
      urgency: request.urgency ?? "medium",
      status: request.status ?? "open",
      contactPhone: request.contactPhone ?? null,
      reportedBy: request.reportedBy ?? "Anonymous",
      userLocation: request.userLocation ?? null,
      assignedVolunteer: request.assignedVolunteer ?? null,
      createdAt: new Date(),
      resolvedAt: null,
    };
    this.assistanceRequests.set(id, record);
    this.saveToDisk();
    return record;
  }

  async updateAssistanceRequest(id: string, updates: Partial<AssistanceRequest>): Promise<AssistanceRequest> {
    const existing = this.assistanceRequests.get(id);
    if (!existing) throw new Error("Assistance request not found");
    const updated = { ...existing, ...updates };
    this.assistanceRequests.set(id, updated);
    this.saveToDisk();
    return updated;
  }

  async getAllEmergencyCallLogs(): Promise<EmergencyCallLog[]> {
    return Array.from(this.emergencyCallLogs.values()).sort(
      (a, b) => new Date(b.createdAt ?? 0).getTime() - new Date(a.createdAt ?? 0).getTime(),
    );
  }

  async createEmergencyCallLog(log: InsertEmergencyCallLog): Promise<EmergencyCallLog> {
    const id = randomUUID();
    const record: EmergencyCallLog = {
      id,
      service: log.service,
      number: log.number,
      userId: log.userId ?? null,
      userLocation: log.userLocation ?? null,
      createdAt: new Date(),
    };
    this.emergencyCallLogs.set(id, record);
    this.saveToDisk();
    return record;
  }

  async getDashboardStats(): Promise<DashboardStats> {
    const users = Array.from(this.users.values());
    const alerts = Array.from(this.safetyAlerts.values());
    const cases = Array.from(this.lostFoundCases.values());

    return {
      totalUsers: users.length,
      activePilgrims: users.filter((u) => !u.isBlocked).length,
      lostFoundCases: cases.filter((c) => c.status === "active").length,
      activeAlerts: alerts.filter((a) => a.isActive).length,
    };
  }
}

type DrizzleDb = NonNullable<typeof db>;

/**
 * PostgreSQL storage powered by Drizzle ORM when DATABASE_URL is configured.
 */
export class DbStorage implements IStorage {
  constructor(private database: DrizzleDb) {}

  async getUser(id: string): Promise<User | undefined> {
    const [user] = await this.database.select().from(users).where(eq(users.id, id));
    return user;
  }

  async getUserByEmail(email: string): Promise<User | undefined> {
    const [user] = await this.database
      .select()
      .from(users)
      .where(eq(users.email, email.trim().toLowerCase()));
    return user;
  }

  async getUserByQrId(qrId: string): Promise<User | undefined> {
    const [user] = await this.database.select().from(users).where(eq(users.qrId, qrId));
    return user;
  }

  async getAllUsers(): Promise<User[]> {
    return this.database.select().from(users).orderBy(desc(users.createdAt));
  }

  async createUser(insertUser: InsertUser, customQrId?: string): Promise<User> {
    const [user] = await this.database
      .insert(users)
      .values({
        ...insertUser,
        email: insertUser.email.trim().toLowerCase(),
        qrId: customQrId ?? generateQrId(),
      })
      .returning();
    return user;
  }

  async updateUser(id: string, updates: Partial<User>): Promise<User> {
    const [user] = await this.database
      .update(users)
      .set(updates)
      .where(eq(users.id, id))
      .returning();
    if (!user) throw new Error("User not found");
    return user;
  }

  async deleteUser(id: string): Promise<boolean> {
    const deleted = await this.database.delete(users).where(eq(users.id, id)).returning({ id: users.id });
    return deleted.length > 0;
  }

  async getAllSafetyAlerts(): Promise<SafetyAlert[]> {
    return this.database.select().from(safetyAlerts).orderBy(desc(safetyAlerts.createdAt));
  }

  async createSafetyAlert(insertAlert: InsertSafetyAlert): Promise<SafetyAlert> {
    const [alert] = await this.database.insert(safetyAlerts).values(insertAlert).returning();
    return alert;
  }

  async updateSafetyAlert(id: string, updates: Partial<SafetyAlert>): Promise<SafetyAlert> {
    const [alert] = await this.database
      .update(safetyAlerts)
      .set(updates)
      .where(eq(safetyAlerts.id, id))
      .returning();
    if (!alert) throw new Error("Safety alert not found");
    return alert;
  }

  async deleteSafetyAlert(id: string): Promise<boolean> {
    const deleted = await this.database
      .delete(safetyAlerts)
      .where(eq(safetyAlerts.id, id))
      .returning({ id: safetyAlerts.id });
    return deleted.length > 0;
  }

  async getAllSpiritualEvents(): Promise<SpiritualEvent[]> {
    return this.database.select().from(spiritualEvents).orderBy(spiritualEvents.dateTime);
  }

  async getSpiritualEvent(id: string): Promise<SpiritualEvent | undefined> {
    const [event] = await this.database
      .select()
      .from(spiritualEvents)
      .where(eq(spiritualEvents.id, id));
    return event;
  }

  async createSpiritualEvent(insertEvent: InsertSpiritualEvent): Promise<SpiritualEvent> {
    const [event] = await this.database.insert(spiritualEvents).values(insertEvent).returning();
    return event;
  }

  async updateSpiritualEvent(id: string, updates: Partial<SpiritualEvent>): Promise<SpiritualEvent> {
    const [event] = await this.database
      .update(spiritualEvents)
      .set(updates)
      .where(eq(spiritualEvents.id, id))
      .returning();
    if (!event) throw new Error("Spiritual event not found");
    return event;
  }

  async deleteSpiritualEvent(id: string): Promise<boolean> {
    const deleted = await this.database
      .delete(spiritualEvents)
      .where(eq(spiritualEvents.id, id))
      .returning({ id: spiritualEvents.id });
    return deleted.length > 0;
  }

  async getAllLostFoundCases(): Promise<LostAndFound[]> {
    return this.database.select().from(lostAndFound).orderBy(desc(lostAndFound.createdAt));
  }

  async getLostFoundCase(id: string): Promise<LostAndFound | undefined> {
    const [case_] = await this.database
      .select()
      .from(lostAndFound)
      .where(eq(lostAndFound.id, id));
    return case_;
  }

  async createLostFoundCase(insertCase: InsertLostAndFound): Promise<LostAndFound> {
    const [case_] = await this.database
      .insert(lostAndFound)
      .values({
        ...insertCase,
        caseNumber:
          insertCase.caseNumber ??
          `LF-${new Date().getFullYear()}-${Date.now().toString().slice(-6)}`,
      })
      .returning();
    return case_;
  }

  async updateLostFoundCase(id: string, updates: Partial<LostAndFound>): Promise<LostAndFound> {
    const [case_] = await this.database
      .update(lostAndFound)
      .set(updates)
      .where(eq(lostAndFound.id, id))
      .returning();
    if (!case_) throw new Error("Lost & Found case not found");
    return case_;
  }

  async deleteLostFoundCase(id: string): Promise<boolean> {
    const deleted = await this.database
      .delete(lostAndFound)
      .where(eq(lostAndFound.id, id))
      .returning({ id: lostAndFound.id });
    return deleted.length > 0;
  }

  async getAllCleanlinessReports(): Promise<CleanlinessReport[]> {
    return this.database
      .select()
      .from(cleanlinessReports)
      .orderBy(desc(cleanlinessReports.createdAt));
  }

  async createCleanlinessReport(insertReport: InsertCleanlinessReport): Promise<CleanlinessReport> {
    const [report] = await this.database
      .insert(cleanlinessReports)
      .values(insertReport)
      .returning();
    return report;
  }

  async updateCleanlinessReport(
    id: string,
    updates: Partial<CleanlinessReport>,
  ): Promise<CleanlinessReport> {
    const [report] = await this.database
      .update(cleanlinessReports)
      .set(updates)
      .where(eq(cleanlinessReports.id, id))
      .returning();
    if (!report) throw new Error("Cleanliness report not found");
    return report;
  }

  async getAllCrowdData(): Promise<CrowdData[]> {
    return this.database.select().from(crowdData).orderBy(desc(crowdData.timestamp));
  }

  async createCrowdData(insertData: InsertCrowdData): Promise<CrowdData> {
    const [data] = await this.database.insert(crowdData).values(insertData).returning();
    return data;
  }

  async updateCrowdData(id: string, updates: Partial<CrowdData>): Promise<CrowdData> {
    const [data] = await this.database
      .update(crowdData)
      .set({ ...updates, timestamp: new Date() })
      .where(eq(crowdData.id, id))
      .returning();
    if (!data) throw new Error("Crowd zone not found");
    return data;
  }

  async deleteCrowdData(id: string): Promise<boolean> {
    const deleted = await this.database
      .delete(crowdData)
      .where(eq(crowdData.id, id))
      .returning({ id: crowdData.id });
    return deleted.length > 0;
  }

  async getAllHelpBooths(): Promise<HelpBooth[]> {
    return this.database.select().from(helpBooths);
  }

  async createHelpBooth(insertBooth: InsertHelpBooth): Promise<HelpBooth> {
    const [booth] = await this.database.insert(helpBooths).values(insertBooth).returning();
    return booth;
  }

  async updateHelpBooth(id: string, updates: Partial<HelpBooth>): Promise<HelpBooth> {
    const [booth] = await this.database
      .update(helpBooths)
      .set(updates)
      .where(eq(helpBooths.id, id))
      .returning();
    if (!booth) throw new Error("Help booth not found");
    return booth;
  }

  async deleteHelpBooth(id: string): Promise<boolean> {
    const deleted = await this.database
      .delete(helpBooths)
      .where(eq(helpBooths.id, id))
      .returning({ id: helpBooths.id });
    return deleted.length > 0;
  }

  async getChatMessages(userId?: string): Promise<ChatMessage[]> {
    if (userId) {
      return this.database
        .select()
        .from(chatMessages)
        .where(eq(chatMessages.userId, userId))
        .orderBy(desc(chatMessages.createdAt));
    }
    return this.database.select().from(chatMessages).orderBy(desc(chatMessages.createdAt));
  }

  async createChatMessage(insertMessage: InsertChatMessage): Promise<ChatMessage> {
    const [message] = await this.database
      .insert(chatMessages)
      .values(insertMessage)
      .returning();
    return message;
  }

  async getAllContactSubmissions(): Promise<ContactSubmission[]> {
    return this.database
      .select()
      .from(contactSubmissions)
      .orderBy(desc(contactSubmissions.createdAt));
  }

  async createContactSubmission(submission: InsertContactSubmission): Promise<ContactSubmission> {
    const [record] = await this.database
      .insert(contactSubmissions)
      .values(submission)
      .returning();
    return record;
  }

  async updateContactSubmission(
    id: string,
    updates: Partial<ContactSubmission>,
  ): Promise<ContactSubmission> {
    const [record] = await this.database
      .update(contactSubmissions)
      .set(updates)
      .where(eq(contactSubmissions.id, id))
      .returning();
    if (!record) throw new Error("Contact submission not found");
    return record;
  }

  async getAllCrowdReports(): Promise<CrowdReport[]> {
    return this.database.select().from(crowdReports).orderBy(desc(crowdReports.createdAt));
  }

  async createCrowdReport(report: InsertCrowdReport): Promise<CrowdReport> {
    const [record] = await this.database.insert(crowdReports).values(report).returning();
    return record;
  }

  async getAllAssistanceRequests(): Promise<AssistanceRequest[]> {
    return this.database
      .select()
      .from(assistanceRequests)
      .orderBy(desc(assistanceRequests.createdAt));
  }

  async createAssistanceRequest(request: InsertAssistanceRequest): Promise<AssistanceRequest> {
    const [record] = await this.database
      .insert(assistanceRequests)
      .values(request)
      .returning();
    return record;
  }

  async updateAssistanceRequest(
    id: string,
    updates: Partial<AssistanceRequest>,
  ): Promise<AssistanceRequest> {
    const [record] = await this.database
      .update(assistanceRequests)
      .set(updates)
      .where(eq(assistanceRequests.id, id))
      .returning();
    if (!record) throw new Error("Assistance request not found");
    return record;
  }

  async getAllEmergencyCallLogs(): Promise<EmergencyCallLog[]> {
    return this.database
      .select()
      .from(emergencyCallLogs)
      .orderBy(desc(emergencyCallLogs.createdAt));
  }

  async createEmergencyCallLog(log: InsertEmergencyCallLog): Promise<EmergencyCallLog> {
    const [record] = await this.database.insert(emergencyCallLogs).values(log).returning();
    return record;
  }

  async getDashboardStats(): Promise<DashboardStats> {
    const [allUsers, allAlerts, allCases] = await Promise.all([
      this.getAllUsers(),
      this.getAllSafetyAlerts(),
      this.getAllLostFoundCases(),
    ]);

    return {
      totalUsers: allUsers.length,
      activePilgrims: allUsers.filter((u) => !u.isBlocked).length,
      lostFoundCases: allCases.filter((c) => c.status === "active").length,
      activeAlerts: allAlerts.filter((a) => a.isActive).length,
    };
  }
}

const localDbPath = path.resolve(process.cwd(), "data", "kumbh-rakshak-db.json");

export const storage: IStorage = db ? new DbStorage(db) : new FileStorage(localDbPath);
export const storageMode = db ? "postgresql" : "local-file";
