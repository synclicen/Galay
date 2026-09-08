import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getCurrentUser, logAction } from "@/lib/galay/auth";

// GET /api/overlays?brandId=...
export async function GET(req: NextRequest) {
  try {
    const me = await getCurrentUser();
    if (!me) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    const url = new URL(req.url);
    const brandId = url.searchParams.get("brandId");
    let where: Record<string, unknown> = {};
    if (brandId) where.brandId = brandId;
    if (me.role !== "super_admin") {
      const assignments = await db.brandAssignment.findMany({
        where: { userId: me.id },
        select: { brandId: true },
      });
      const ids = assignments.map((a) => a.brandId);
      where = { ...where, brandId: { in: ids } };
    }
    const overlays = await db.overlay.findMany({
      where,
      include: { brand: true },
      orderBy: { createdAt: "desc" },
    });
    return NextResponse.json({ overlays });
  } catch (e) {
    console.error("GET /api/overlays error:", e);
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}

// POST /api/overlays — Super Admin only
export async function POST(req: NextRequest) {
  try {
    const me = await getCurrentUser();
    if (!me) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    if (me.role !== "super_admin") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
    const body = await req.json();
    const { brandId, platform, name, fileUrl, width, height, fileSize } = body;
    if (!brandId || !platform || !name) {
      return NextResponse.json(
        { error: "brandId, platform, name wajib" },
        { status: 400 }
      );
    }
    // Upsert: one overlay per brand per platform
    const existing = await db.overlay.findUnique({
      where: { brandId_platform: { brandId, platform } },
    });
    let overlay;
    if (existing) {
      overlay = await db.overlay.update({
        where: { id: existing.id },
        data: { name, fileUrl, width, height, fileSize },
      });
    } else {
      overlay = await db.overlay.create({
        data: { brandId, platform, name, fileUrl, width, height, fileSize },
      });
    }
    await logAction(me.id, "save_overlay", "overlay", `${platform}: ${name}`, {
      overlayId: overlay.id,
    });
    return NextResponse.json({ overlay });
  } catch (e) {
    console.error("POST /api/overlays error:", e);
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}

// DELETE /api/overlays?id=...
export async function DELETE(req: NextRequest) {
  try {
    const me = await getCurrentUser();
    if (!me) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    if (me.role !== "super_admin") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
    const url = new URL(req.url);
    const id = url.searchParams.get("id");
    if (!id) return NextResponse.json({ error: "ID wajib" }, { status: 400 });
    await db.overlay.delete({ where: { id } });
    await logAction(me.id, "delete_overlay", "overlay", `ID: ${id}`);
    return NextResponse.json({ ok: true });
  } catch (e) {
    console.error("DELETE /api/overlays error:", e);
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}
