import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/galay/auth";

// GET /api/audit — Super Admin only
export async function GET(req: NextRequest) {
  try {
    const me = await getCurrentUser();
    if (!me) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    if (me.role !== "super_admin") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
    const url = new URL(req.url);
    const limit = parseInt(url.searchParams.get("limit") || "50", 10);
    const category = url.searchParams.get("category");
    const where: Record<string, unknown> = {};
    if (category) where.category = category;
    const logs = await db.auditLog.findMany({
      where,
      include: {
        user: {
          select: { id: true, name: true, email: true, role: true },
        },
      },
      orderBy: { createdAt: "desc" },
      take: Math.min(limit, 200),
    });
    return NextResponse.json({ logs });
  } catch (e) {
    console.error("GET /api/audit error:", e);
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}
