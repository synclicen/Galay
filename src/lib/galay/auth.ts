import { db } from "@/lib/db";
import { cookies } from "next/headers";

const SESSION_COOKIE = "galay_session";
const SESSION_MAX_AGE = 60 * 60 * 24 * 7; // 7 days

// ============================================================
// PASSWORD HASHING (Web Crypto API — works in Node + Workers)
// ============================================================
// Uses PBKDF2 with SHA-256, 100,000 iterations, 32-byte salt, 32-byte derived key.
// Output format: pbkdf2$iterations$saltHex$hashHex

const PBKDF2_ITERATIONS = 100_000;
const SALT_LENGTH = 32; // bytes
const KEY_LENGTH = 32; // bytes

function bufferToHex(buf: ArrayBuffer | Uint8Array): string {
  const bytes = buf instanceof Uint8Array ? buf : new Uint8Array(buf);
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

function hexToBuffer(hex: string): Uint8Array {
  const bytes = new Uint8Array(hex.length / 2);
  for (let i = 0; i < hex.length; i += 2) {
    bytes[i / 2] = parseInt(hex.slice(i, i + 2), 16);
  }
  return bytes;
}

export async function hashPassword(password: string): Promise<string> {
  const salt = new Uint8Array(SALT_LENGTH);
  crypto.getRandomValues(salt);
  const passwordKey = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(password),
    { name: "PBKDF2" },
    false,
    ["deriveBits"]
  );
  const derivedBits = await crypto.subtle.deriveBits(
    {
      name: "PBKDF2",
      salt,
      iterations: PBKDF2_ITERATIONS,
      hash: "SHA-256",
    },
    passwordKey,
    KEY_LENGTH * 8
  );
  return `pbkdf2$${PBKDF2_ITERATIONS}$${bufferToHex(salt)}$${bufferToHex(derivedBits)}`;
}

export async function verifyPassword(
  password: string,
  stored: string
): Promise<boolean> {
  try {
    const parts = stored.split("$");
    if (parts.length !== 4 || parts[0] !== "pbkdf2") return false;
    const iterations = parseInt(parts[1], 10);
    const salt = hexToBuffer(parts[2]);
    const expectedHash = parts[3];

    const passwordKey = await crypto.subtle.importKey(
      "raw",
      new TextEncoder().encode(password),
      { name: "PBKDF2" },
      false,
      ["deriveBits"]
    );
    const derivedBits = await crypto.subtle.deriveBits(
      {
        name: "PBKDF2",
        salt,
        iterations,
        hash: "SHA-256",
      },
      passwordKey,
      KEY_LENGTH * 8
    );
    const actualHash = bufferToHex(derivedBits);
    // Constant-time comparison
    if (actualHash.length !== expectedHash.length) return false;
    let diff = 0;
    for (let i = 0; i < actualHash.length; i++) {
      diff |= actualHash.charCodeAt(i) ^ expectedHash.charCodeAt(i);
    }
    return diff === 0;
  } catch {
    return false;
  }
}

// ============================================================
// Backward-compat: verify legacy bcrypt hashes (for existing local dev DBs)
// ============================================================
export async function verifyPasswordAny(
  password: string,
  stored: string
): Promise<boolean> {
  // Try new PBKDF2 format first
  if (stored.startsWith("pbkdf2$")) {
    return verifyPassword(password, stored);
  }
  // Try legacy bcrypt format (Node-only, won't work in Workers)
  try {
    const bcrypt = await import("bcryptjs");
    return bcrypt.compare(password, stored);
  } catch {
    return false;
  }
}

export function generateTemporaryPassword(length = 16): string {
  const chars =
    "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789@#$%";
  const bytes = new Uint8Array(length);
  crypto.getRandomValues(bytes);
  let result = "";
  for (let i = 0; i < length; i++) {
    result += chars[bytes[i] % chars.length];
  }
  return result;
}

// ============================================================
// SESSION MANAGEMENT (HMAC via Web Crypto API)
// ============================================================

const SECRET =
  process.env.GALAY_SESSION_SECRET ||
  "galay-dev-secret-CHANGE-IN-PRODUCTION-MIN-32-CHARS-LONG";

let cachedKey: CryptoKey | null = null;

async function getSigningKey(): Promise<CryptoKey> {
  if (cachedKey) return cachedKey;
  cachedKey = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(SECRET),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign", "verify"]
  );
  return cachedKey;
}

async function sign(data: string): Promise<string> {
  const key = await getSigningKey();
  const sig = await crypto.subtle.sign(
    "HMAC",
    key,
    new TextEncoder().encode(data)
  );
  return bufferToHex(sig);
}

async function verifySig(data: string, signature: string): Promise<boolean> {
  try {
    const key = await getSigningKey();
    const sigBytes = hexToBuffer(signature);
    return crypto.subtle.verify(
      "HMAC",
      key,
      sigBytes,
      new TextEncoder().encode(data)
    );
  } catch {
    return false;
  }
}

export async function createSession(userId: string): Promise<string> {
  const issuedAt = Date.now();
  const expiresAt = issuedAt + SESSION_MAX_AGE * 1000;
  const payload = `${userId}:${issuedAt}:${expiresAt}`;
  const signature = await sign(payload);
  return `${payload}.${signature}`;
}

export async function verifySession(
  token: string
): Promise<{ userId: string; issuedAt: number; expiresAt: number } | null> {
  try {
    const lastDot = token.lastIndexOf(".");
    if (lastDot === -1) return null;
    const payload = token.slice(0, lastDot);
    const signature = token.slice(lastDot + 1);
    const ok = await verifySig(payload, signature);
    if (!ok) return null;
    const [userId, issuedAtStr, expiresAtStr] = payload.split(":");
    const issuedAt = parseInt(issuedAtStr, 10);
    const expiresAt = parseInt(expiresAtStr, 10);
    if (Date.now() > expiresAt) return null;
    return { userId, issuedAt, expiresAt };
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
  const payload = await verifySession(token);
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
