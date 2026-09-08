import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getCurrentUser, logAction } from "@/lib/galay/auth";

// GET /api/brands — list brands (filtered by role)
export async function GET() {
  try {
    const me = await getCurrentUser();
    if (!me) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    let brands;
    if (me.role === "super_admin") {
      brands = await db.brand.findMany({
        include: {
          _count: { select: { overlays: true, musicTracks: true, projects: true } },
        },
        orderBy: { createdAt: "desc" },
      });
    } else {
      const assignments = await db.brandAssignment.findMany({
        where: { userId: me.id },
        include: {
          brand: {
            include: {
              _count: {
                select: { overlays: true, musicTracks: true, projects: true },
              },
            },
          },
        },
      });
      brands = assignments.map((a) => a.brand);
    }
    return NextResponse.json({ brands });
  } catch (e) {
    console.error("GET /api/brands error:", e);
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}

// POST /api/brands — Super Admin only
export async function POST(req: NextRequest) {
  try {
    const me = await getCurrentUser();
    if (!me) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    if (me.role !== "super_admin") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
    const body = await req.json();
    const { name, description, color } = body;
    if (!name) return NextResponse.json({ error: "Name wajib" }, { status: 400 });
    const slug = String(name)
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "");
    const exists = await db.brand.findUnique({ where: { slug } });
    if (exists) {
      return NextResponse.json({ error: "Brand slug sudah ada" }, { status: 409 });
    }
    const brand = await db.brand.create({
      data: { name, slug, description, color },
    });
    await logAction(me.id, "create_brand", "admin", `Brand: ${name}`, {
      brandId: brand.id,
    });
    return NextResponse.json({ brand });
  } catch (e) {
    console.error("POST /api/brands error:", e);
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}
