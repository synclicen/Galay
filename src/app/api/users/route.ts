import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import {
  getCurrentUser,
  generateTemporaryPassword,
  hashPassword,
  logAction,
} from "@/lib/galay/auth";

// GET /api/users — Super Admin only: list all users
export async function GET() {
  try {
    const me = await getCurrentUser();
    if (!me) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    if (me.role !== "super_admin") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
    const users = await db.user.findMany({
      select: {
        id: true,
        email: true,
        username: true,
        name: true,
        role: true,
        status: true,
        phone: true,
        createdAt: true,
        lastLoginAt: true,
        _count: { select: { projects: true } },
      },
      orderBy: { createdAt: "desc" },
    });
    return NextResponse.json({ users });
  } catch (e) {
    console.error("GET /api/users error:", e);
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}

// POST /api/users — Super Admin only: create new editor/viewer account (invitation-only)
export async function POST(req: NextRequest) {
  try {
    const me = await getCurrentUser();
    if (!me) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    if (me.role !== "super_admin") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
    const body = await req.json();
    const { name, email, username, role, phone, brandIds } = body;
    if (!name || !email || !username || !role) {
      return NextResponse.json(
        { error: "Name, email, username, dan role wajib diisi" },
        { status: 400 }
      );
    }
    if (!["editor", "viewer", "super_admin"].includes(role)) {
      return NextResponse.json({ error: "Invalid role" }, { status: 400 });
    }
    const exists = await db.user.findFirst({
      where: {
        OR: [{ email: String(email).toLowerCase() }, { username: String(username) }],
      },
    });
    if (exists) {
      return NextResponse.json(
        { error: "Email atau username sudah dipakai" },
        { status: 409 }
      );
    }
    const tempPassword = generateTemporaryPassword();
    const hash = await hashPassword(tempPassword);
    const user = await db.user.create({
      data: {
        name,
        email: String(email).toLowerCase(),
        username,
        role,
        phone: phone || null,
        passwordHash: hash,
        mustChangePwd: true,
        status: "active",
        createdBy: me.id,
      },
    });
    // NOTE: Prisma createMany() is not supported by the D1 adapter.
    // We use individual create() calls in a loop instead.
    if (Array.isArray(brandIds) && brandIds.length > 0) {
      for (const brandId of brandIds) {
        // Check for existing assignment (skipDuplicates equivalent)
        const existing = await db.brandAssignment.findUnique({
          where: { userId_brandId: { userId: user.id, brandId } },
        });
        if (!existing) {
          await db.brandAssignment.create({
            data: { userId: user.id, brandId },
          });
        }
      }
    }
    await logAction(
      me.id,
      "create_user",
      "admin",
      `Created ${role}: ${email}`,
      { newUserId: user.id }
    );
    return NextResponse.json({
      user: {
        id: user.id,
        email: user.email,
        username: user.username,
        name: user.name,
        role: user.role,
      },
      temporaryPassword: tempPassword,
    });
  } catch (e) {
    console.error("POST /api/users error:", e);
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}
