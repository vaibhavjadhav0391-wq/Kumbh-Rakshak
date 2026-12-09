import { apiRequest, queryClient } from "./queryClient";

async function fetchJson<T = any>(url: string): Promise<T> {
  const response = await fetch(url, { credentials: "include" });
  if (!response.ok) {
    const body = await response.json().catch(() => ({}));
    throw new Error(body.message || `${response.status}: ${response.statusText}`);
  }
  return response.json();
}

export const api = {
  // Authentication
  async getMe() {
    const response = await fetch("/api/auth/me", { credentials: "include", cache: "no-store" });
    if (response.status === 401) {
      return { user: null };
    }
    if (!response.ok) {
      throw new Error("Failed to check authentication session");
    }
    return response.json();
  },

  async login(email: string, password: string) {
    const response = await apiRequest("POST", "/api/auth/login", { email, password });
    return response.json();
  },

  async register(data: {
    name: string;
    email: string;
    password: string;
    phone?: string;
    emergencyContact?: string;
    age?: number;
    bloodGroup?: string;
    guardianContact?: string;
  }) {
    const response = await apiRequest("POST", "/api/auth/register", data);
    return response.json();
  },

  async logout() {
    const response = await apiRequest("POST", "/api/auth/logout");
    return response.json();
  },

  async adminStatus() {
    return fetchJson<{ needsSetup: boolean }>("/api/admin/status");
  },

  async adminSetup(data: { name: string; email: string; password: string; phone?: string }) {
    const response = await apiRequest("POST", "/api/admin/setup", data);
    return response.json();
  },

  async adminLogin(email: string, password: string) {
    const response = await apiRequest("POST", "/api/admin/login", { email, password });
    return response.json();
  },

  async adminVerifyOtp(otp: string) {
    const response = await apiRequest("POST", "/api/admin/verify-otp", { otp });
    return response.json();
  },

  // Users
  async getUsers() {
    return fetchJson("/api/users");
  },

  async createUser(userData: any) {
    const response = await apiRequest("POST", "/api/users", userData);
    queryClient.invalidateQueries({ queryKey: ["/api/users"] });
    return response.json();
  },

  async updateUser(id: string, updates: any) {
    const response = await apiRequest("PATCH", `/api/users/${id}`, updates);
    queryClient.invalidateQueries({ queryKey: ["/api/users"] });
    return response.json();
  },

  async updateMyProfile(updates: any) {
    const response = await apiRequest("PATCH", "/api/users/me", updates);
    return response.json();
  },

  async deleteUser(id: string) {
    const response = await apiRequest("DELETE", `/api/users/${id}`);
    queryClient.invalidateQueries({ queryKey: ["/api/users"] });
    return response.json();
  },

  async sendWelcomeEmails(userId?: string) {
    const response = await apiRequest("POST", "/api/users/send-welcome", userId ? { userId } : {});
    return response.json();
  },

  // Safety Alerts
  async getSafetyAlerts() {
    return fetchJson("/api/safety-alerts");
  },

  async createSafetyAlert(alertData: any) {
    const response = await apiRequest("POST", "/api/safety-alerts", alertData);
    queryClient.invalidateQueries({ queryKey: ["/api/safety-alerts"] });
    return response.json();
  },

  async updateSafetyAlert(id: string, updates: any) {
    const response = await apiRequest("PATCH", `/api/safety-alerts/${id}`, updates);
    queryClient.invalidateQueries({ queryKey: ["/api/safety-alerts"] });
    return response.json();
  },

  async deleteSafetyAlert(id: string) {
    const response = await apiRequest("DELETE", `/api/safety-alerts/${id}`);
    queryClient.invalidateQueries({ queryKey: ["/api/safety-alerts"] });
    return response.json();
  },

  // Spiritual Events
  async getSpiritualEvents() {
    return fetchJson("/api/spiritual-events");
  },

  async createSpiritualEvent(eventData: any) {
    const response = await apiRequest("POST", "/api/spiritual-events", eventData);
    queryClient.invalidateQueries({ queryKey: ["/api/spiritual-events"] });
    return response.json();
  },

  async updateSpiritualEvent(id: string, updates: any) {
    const response = await apiRequest("PATCH", `/api/spiritual-events/${id}`, updates);
    queryClient.invalidateQueries({ queryKey: ["/api/spiritual-events"] });
    return response.json();
  },

  async deleteSpiritualEvent(id: string) {
    const response = await apiRequest("DELETE", `/api/spiritual-events/${id}`);
    queryClient.invalidateQueries({ queryKey: ["/api/spiritual-events"] });
    return response.json();
  },

  async toggleEventReminder(eventId: string) {
    const response = await apiRequest("POST", `/api/spiritual-events/${eventId}/remind`);
    queryClient.invalidateQueries({ queryKey: ["/api/spiritual-events"] });
    return response.json();
  },

  // Lost & Found
  async getLostFoundCases() {
    return fetchJson("/api/lost-found");
  },

  async createLostFoundCase(caseData: any) {
    const response = await apiRequest("POST", "/api/lost-found", caseData);
    queryClient.invalidateQueries({ queryKey: ["/api/lost-found"] });
    return response.json();
  },

  async updateLostFoundCase(id: string, updates: any) {
    const response = await apiRequest("PATCH", `/api/lost-found/${id}`, updates);
    queryClient.invalidateQueries({ queryKey: ["/api/lost-found"] });
    return response.json();
  },

  async deleteLostFoundCase(id: string) {
    const response = await apiRequest("DELETE", `/api/lost-found/${id}`);
    queryClient.invalidateQueries({ queryKey: ["/api/lost-found"] });
    return response.json();
  },

  // Cleanliness Reports
  async getCleanlinessReports() {
    return fetchJson("/api/cleanliness-reports");
  },

  async createCleanlinessReport(reportData: any) {
    const response = await apiRequest("POST", "/api/cleanliness-reports", reportData);
    queryClient.invalidateQueries({ queryKey: ["/api/cleanliness-reports"] });
    return response.json();
  },

  async updateCleanlinessReport(id: string, updates: any) {
    const response = await apiRequest("PATCH", `/api/cleanliness-reports/${id}`, updates);
    queryClient.invalidateQueries({ queryKey: ["/api/cleanliness-reports"] });
    return response.json();
  },

  // Crowd Data
  async getCrowdData() {
    return fetchJson("/api/crowd-data");
  },

  async createCrowdData(crowdData: any) {
    const response = await apiRequest("POST", "/api/crowd-data", crowdData);
    queryClient.invalidateQueries({ queryKey: ["/api/crowd-data"] });
    return response.json();
  },

  async updateCrowdData(id: string, updates: any) {
    const response = await apiRequest("PATCH", `/api/crowd-data/${id}`, updates);
    queryClient.invalidateQueries({ queryKey: ["/api/crowd-data"] });
    return response.json();
  },

  async deleteCrowdData(id: string) {
    const response = await apiRequest("DELETE", `/api/crowd-data/${id}`);
    queryClient.invalidateQueries({ queryKey: ["/api/crowd-data"] });
    return response.json();
  },

  // Help Booths
  async getHelpBooths() {
    return fetchJson("/api/help-booths");
  },

  async createHelpBooth(boothData: any) {
    const response = await apiRequest("POST", "/api/help-booths", boothData);
    queryClient.invalidateQueries({ queryKey: ["/api/help-booths"] });
    return response.json();
  },

  async updateHelpBooth(id: string, updates: any) {
    const response = await apiRequest("PATCH", `/api/help-booths/${id}`, updates);
    queryClient.invalidateQueries({ queryKey: ["/api/help-booths"] });
    return response.json();
  },

  async deleteHelpBooth(id: string) {
    const response = await apiRequest("DELETE", `/api/help-booths/${id}`);
    queryClient.invalidateQueries({ queryKey: ["/api/help-booths"] });
    return response.json();
  },

  // Admin Ops / Reports
  async getContactSubmissions() {
    return fetchJson("/api/contact/submissions");
  },

  async getCrowdReports() {
    return fetchJson("/api/crowd-reports");
  },

  async getAssistanceRequests() {
    return fetchJson("/api/assistance-requests");
  },

  async updateAssistanceRequest(id: string, updates: any) {
    const response = await apiRequest("PATCH", `/api/assistance-requests/${id}`, updates);
    return response.json();
  },

  async getEmergencyLogs() {
    return fetchJson("/api/emergency/logs");
  },

  // Dashboard Stats
  async getDashboardStats() {
    return fetchJson("/api/dashboard/stats");
  },

  // Chat Messages
  async getChatMessages(userId?: string) {
    const url = userId ? `/api/chat-messages?userId=${encodeURIComponent(userId)}` : "/api/chat-messages";
    return fetchJson(url);
  },

  async createChatMessage(messageData: any) {
    const response = await apiRequest("POST", "/api/chat-messages", messageData);
    return response.json();
  },

  async askChatbot(message: string, userId?: string) {
    const response = await apiRequest("POST", "/api/chat/ask", { message, userId });
    return response.json();
  },

  // Emergency Functions
  async broadcastEmergencySMS(message: string) {
    const response = await apiRequest("POST", "/api/emergency/broadcast-sms", { message });
    return response.json();
  },

  async activateEvacuationRoute() {
    const response = await apiRequest("POST", "/api/emergency/activate-evacuation", {});
    queryClient.invalidateQueries({ queryKey: ["/api/safety-alerts"] });
    return response.json();
  },

  async deactivateEvacuationRoute() {
    const response = await apiRequest("POST", "/api/emergency/deactivate-evacuation", {});
    queryClient.invalidateQueries({ queryKey: ["/api/safety-alerts"] });
    return response.json();
  },
};

export function createPollingSubscription(
  endpoint: string,
  callback: (data: any) => void,
  interval: number = 5000,
) {
  const poll = async () => {
    try {
      const response = await fetch(endpoint, { credentials: "include" });
      if (!response.ok) return;
      const data = await response.json();
      callback(data);
    } catch (error) {
      console.error(`Polling error for ${endpoint}:`, error);
    }
  };

  poll();
  const intervalId = setInterval(poll, interval);
  return () => clearInterval(intervalId);
}

/**
 * Subscribes to live server WebSocket events on `/ws` with automatic reconnect.
 */
export function subscribeToWebSocket(
  onMessage: (event: { topic: string; payload?: any; timestamp?: string }) => void,
): () => void {
  let closed = false;
  let socket: WebSocket | null = null;
  let reconnectTimer: ReturnType<typeof setTimeout> | null = null;

  const connect = () => {
    if (closed || typeof window === "undefined") return;
    const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
    const wsUrl = `${protocol}//${window.location.host}/ws`;
    socket = new WebSocket(wsUrl);

    socket.onmessage = (event) => {
      try {
        const parsed = JSON.parse(event.data);
        onMessage(parsed);
      } catch {
        // Ignore malformed frames
      }
    };

    socket.onclose = () => {
      if (!closed) {
        reconnectTimer = setTimeout(connect, 3000);
      }
    };
  };

  connect();

  return () => {
    closed = true;
    if (reconnectTimer) clearTimeout(reconnectTimer);
    if (socket && socket.readyState === WebSocket.OPEN) {
      socket.close();
    }
  };
}
