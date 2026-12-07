import type { Server } from "http";
import { WebSocket, WebSocketServer } from "ws";

export type BroadcastTopic =
  | "safety_alert"
  | "crowd_update"
  | "lost_found_update"
  | "spiritual_event_update"
  | "cleanliness_update"
  | "help_booth_update"
  | "assistance_request"
  | "emergency_alert";

let wss: WebSocketServer | null = null;

/**
 * Attaches a WebSocket server at `/ws` for real-time updates without
 * interfering with Vite's HMR WebSocket endpoint.
 */
export function setupWebSocketServer(httpServer: Server): WebSocketServer {
  wss = new WebSocketServer({ server: httpServer, path: "/ws" });

  wss.on("connection", (socket) => {
    socket.send(
      JSON.stringify({
        topic: "connected",
        timestamp: new Date().toISOString(),
      }),
    );
  });

  return wss;
}

/**
 * Broadcasts a JSON event payload to all connected WebSocket clients.
 */
export function broadcastEvent(topic: BroadcastTopic, payload?: unknown): void {
  if (!wss) return;
  const message = JSON.stringify({
    topic,
    payload,
    timestamp: new Date().toISOString(),
  });

  wss.clients.forEach((client) => {
    if (client.readyState === WebSocket.OPEN) {
      client.send(message);
    }
  });
}
