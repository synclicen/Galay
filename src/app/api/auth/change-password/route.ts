import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import {
  getCurrentUser,
  hashPassword,
  logAction,
  verifyPasswordAny,
} from "@/lib/galay/auth";

export async function POST(req: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const body = await req.json();
    const { currentPassword, newPassword } = body;
    if (!currentPassword || !newPassword) {
      return NextResponse.json(
        { error: "Password lama dan baru wajib diisi" },
        { status: 400 }
      );
    }
    if (newPassword.length < 8) {
      return NextResponse.json(
        { error: "Password baru minimal 8 karakter" },
        { status: 400 }
      );
    }
    const fullUser = await db.user.findUnique({ where: { id: user.id } });
    if (!fullUser) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }
    const ok = await verifyPasswordAny(currentPassword, fullUser.passwordHash);
    if (!ok) {
      return NextResponse.json(
        { error: "Password lama salah" },
        { status: 401 }
      );
    }
    const newHash = await hashPassword(newPassword);
    await db.user.update({
      where: { id: user.id },
      data: { passwordHash: newHash, mustChangePwd: false },
    });
    await logAction(user.id, "change_password", "auth");
    return NextResponse.json({ ok: true });
  } catch (e) {
    console.error("Change password error:", e);
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}
