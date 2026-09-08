import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import {
  clearSessionCookie,
  logAction,
  setSessionCookie,
  verifyPasswordAny,
} from "@/lib/galay/auth";
import { SECURITY_POLICY } from "@/lib/galay/constants";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { email, password } = body;
    if (!email || !password) {
      return NextResponse.json(
        { error: "Email dan password wajib diisi" },
        { status: 400 }
      );
    }
    const user = await db.user.findUnique({
      where: { email: String(email).toLowerCase().trim() },
    });
    if (!user) {
      return NextResponse.json(
        { error: "Email atau password salah" },
        { status: 401 }
      );
    }
    if (user.status !== "active") {
      return NextResponse.json(
        { error: "Akun non-aktif. Hubungi Super Admin." },
        { status: 403 }
      );
    }
    if (user.lockedUntil && user.lockedUntil > new Date()) {
      const minutesLeft = Math.ceil(
        (user.lockedUntil.getTime() - Date.now()) / 60000
      );
      return NextResponse.json(
        {
          error: `Akun terkunci. Coba lagi dalam ${minutesLeft} menit.`,
        },
        { status: 423 }
      );
    }
    const ok = await verifyPasswordAny(password, user.passwordHash);
    if (!ok) {
      const failedLogins = user.failedLogins + 1;
      const shouldLock =
        failedLogins >= SECURITY_POLICY.failedLoginLockoutThreshold;
      await db.user.update({
        where: { id: user.id },
        data: {
          failedLogins,
          lockedUntil: shouldLock
            ? new Date(Date.now() + SECURITY_POLICY.failedLoginLockoutMinutes * 60000)
            : null,
        },
      });
      await logAction(user.id, "login_failed", "auth", `email=${email}`);
      return NextResponse.json(
        { error: "Email atau password salah" },
        { status: 401 }
      );
    }
    await db.user.update({
      where: { id: user.id },
      data: {
        failedLogins: 0,
        lockedUntil: null,
        lastLoginAt: new Date(),
      },
    });
    await setSessionCookie(user.id);
    await logAction(user.id, "login_success", "auth");
    return NextResponse.json({
      id: user.id,
      email: user.email,
      username: user.username,
      name: user.name,
      role: user.role,
      mustChangePwd: user.mustChangePwd,
    });
  } catch (e) {
    console.error("Login error:", e);
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}

export async function DELETE() {
  await clearSessionCookie();
  return NextResponse.json({ ok: true });
}
