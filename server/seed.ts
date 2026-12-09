import { pool } from "./db";
import { hashPassword } from "./password";
import type { IStorage } from "./storage";

/**
 * Bootstraps an initial admin account only if ADMIN_EMAIL and ADMIN_PASSWORD
 * are explicitly configured in environment variables and no admin exists yet.
 * No dummy/demo records are seeded automatically.
 */
export async function seedStorageIfEmpty(storage: IStorage): Promise<void> {
  if (pool) {
    await pool.query("ALTER TABLE lost_and_found ADD COLUMN IF NOT EXISTS reporter_id text");
  }

  const adminEmail = process.env.ADMIN_EMAIL?.trim();
  const adminPassword = process.env.ADMIN_PASSWORD;
  if (!adminEmail || !adminPassword) {
    return;
  }

  const existingUsers = await storage.getAllUsers();
  const hasAdmin = existingUsers.some((u) => u.role === "admin");
  if (hasAdmin) {
    return;
  }

  const existing = await storage.getUserByEmail(adminEmail);
  if (existing) {
    await storage.updateUser(existing.id, { role: "admin", isVerified: true });
    return;
  }

  await storage.createUser({
    email: adminEmail,
    password: hashPassword(adminPassword),
    name: process.env.ADMIN_NAME?.trim() || "Administrator",
    role: "admin",
    isVerified: true,
    isBlocked: false,
    savedRoutes: [],
    language: "en",
  });
}
