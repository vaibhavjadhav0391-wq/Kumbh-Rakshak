import { randomBytes, scryptSync, timingSafeEqual } from "crypto";
import type { PublicUser, User } from "@shared/schema";

const KEY_LENGTH = 64;

/**
 * Hashes a plaintext password using scrypt with a per-user random salt.
 */
export function hashPassword(password: string): string {
  const salt = randomBytes(16).toString("hex");
  const derivedKey = scryptSync(password, salt, KEY_LENGTH).toString("hex");
  return `${salt}:${derivedKey}`;
}

/**
 * Verifies a plaintext password against a stored `salt:hash` string.
 */
export function verifyPassword(password: string, stored: string): boolean {
  if (!stored) return false;
  if (!stored.includes(":")) {
    return password === stored;
  }

  const [salt, keyHex] = stored.split(":");
  if (!salt || !keyHex) return false;

  const keyBuf = Buffer.from(keyHex, "hex");
  const derivedBuf = scryptSync(password, salt, KEY_LENGTH);
  if (keyBuf.length !== derivedBuf.length) return false;

  return timingSafeEqual(keyBuf, derivedBuf);
}

/**
 * Removes the password hash before sending a user record to clients.
 */
export function sanitizeUser(user: User): PublicUser {
  const { password: _password, ...safeUser } = user;
  return safeUser;
}

/**
 * Generates a unique pilgrim QR identifier.
 */
export function generateQrId(): string {
  return `KMB-${new Date().getFullYear()}-${randomBytes(3).toString("hex").toUpperCase()}`;
}
