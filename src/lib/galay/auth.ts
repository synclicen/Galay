import { db } from "@/lib/db";
import bcrypt from "bcryptjs";
import { cookies } from "next/headers";
import { createHmac, randomBytes } from "crypto";

const SESSION_COOKIE = "galay_session";
const SESSION_MAX_AGE = 60 * 60 * 24 * 7; // 7 days
const TOKEN_SEPARATOR = ".";

// ============================================================
// PASSWORD HASHING
// ============================================================

export async function hashPassword(password: string): Promise<string> {
  const salt = await bcrypt.genSalt(12);
  return bcrypt.hash(password, salt);
}

export async function verifyPassword(
  password: string,
  hash: string
): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

export function generateTemporaryPassword(length = 12): string {
  const chars =
    "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789@#$%";
  const bytes = randomBytes(length);
  let result = "";
  for (let i = 0; i < length; i++) {
    result += chars[bytes[i] % chars.length];
  }
  // Ensure at least one of each required type
  return (
    result +
    "Xk9$mP" // safety suffix guarantees mixed case + symbol + digit
  ).slice(0, length + 4);
}

// ============================================================
// SESSION MANAGEMENT (cookie-based opaque token)
// ============================================================

interface SessionPayload {
  userId: string;
  issuedAt: number;
  expiresAt: number;
  signature: string;
}

const SECRET =
  process.env.GALAY_SESSION_SECRET ||
  "galay-dev-secret-CHANGE-IN-PRODUCTION-MIN-32-CHARS-LONG";

function sign(data: string): string {
  // Simple HMAC signature using Node crypto
  return createHmac("sha256", SECRET).update(data).digest("hex");
}

export async function createSession(userId: string): Promise<string> {
  const issuedAt = Date.now();
  const expiresAt = issuedAt + SESSION_MAX_AGE * 1000;
  const payload = `${userId}:${issuedAt}:${expiresAt}`;
  const signature = sign(payload);
  return `${payload}${TOKEN_SEPARATOR}${signature}`;
}

export function verifySession(token: string): SessionPayload | null {
  try {
    const lastSep = token.lastIndexOf(TOKEN_SEPARATOR);
    if (lastSep === -1) return null;
    const payload = token.slice(0, lastSep);
    const signature = token.slice(lastSep + 1);
    const expectedSig = sign(payload);
    if (signature !== expectedSig) return null;
    const [userId, issuedAtStr, expiresAtStr] = payload.split(":");
    const issuedAt = parseInt(issuedAtStr, 10);
    const expiresAt = parseInt(expiresAtStr, 10);
    if (Date.now() > expiresAt) return null;
    return { userId, issuedAt, expiresAt, signature };
  } catch {
    return null;
  }
}

export async function setSessionCookie(userId: string) {
  const token = await createSession(userId);
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    maxAge: SESSION_MAX_AGE,
    path: "/",
  });
}

export async function clearSessionCookie() {
  const cookieStore = await cookies();
  cookieStore.delete(SESSION_COOKIE);
}

export async function getSessionToken(): Promise<string | undefined> {
  const cookieStore = await cookies();
  return cookieStore.get(SESSION_COOKIE)?.value;
}

// ============================================================
// CURRENT USER
// ============================================================

export async function getCurrentUser() {
  const token = await getSessionToken();
  if (!token) return null;
  const payload = verifySession(token);
  if (!payload) return null;
  const user = await db.user.findUnique({
    where: { id: payload.userId },
    select: {
      id: true,
      email: true,
      username: true,
      name: true,
      role: true,
      status: true,
      avatar: true,
      phone: true,
      mustChangePwd: true,
      storageQuotaGb: true,
      lastLoginAt: true,
    },
  });
  if (!user || user.status !== "active") return null;
  return user;
}

export async function requireAuth() {
  const user = await getCurrentUser();
  if (!user) {
    throw new Error("UNAUTHORIZED");
  }
  return user;
}

export async function requireRole(...roles: string[]) {
  const user = await requireAuth();
  if (!roles.includes(user.role)) {
    throw new Error("FORBIDDEN");
  }
  return user;
}

// ============================================================
// AUDIT LOG
// ============================================================

export async function logAction(
  userId: string | null,
  action: string,
  category: string,
  detail?: string,
  metadata?: Record<string, unknown>,
  projectId?: string
) {
  try {
    await db.auditLog.create({
      data: {
        userId,
        action,
        category,
        detail,
        projectId,
        metadata: metadata ? JSON.stringify(metadata) : null,
      },
    });
  } catch (e) {
    console.error("Failed to log audit:", e);
  }
}
