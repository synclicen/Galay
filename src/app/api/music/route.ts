import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getCurrentUser, logAction } from "@/lib/galay/auth";

// GET /api/music — list music tracks (filtered by role & brand)
export async function GET(req: NextRequest) {
  try {
    const me = await getCurrentUser();
    if (!me) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    const url = new URL(req.url);
    const mood = url.searchParams.get("mood");
    const source = url.searchParams.get("source");
    const brandId = url.searchParams.get("brandId");

    let allowedBrandIds: string[] = [];
    if (me.role === "super_admin") {
      const allBrands = await db.brand.findMany({ select: { id: true } });
      allowedBrandIds = allBrands.map((b) => b.id);
    } else {
      const assignments = await db.brandAssignment.findMany({
        where: { userId: me.id },
        select: { brandId: true },
      });
      allowedBrandIds = assignments.map((a) => a.brandId);
    }
    // Always include global tracks (brandId = null)
    const where: Record<string, unknown> = {
      status: "active",
      AND: [
        {
          OR: [
            { brandId: null },
            ...(allowedBrandIds.length > 0
              ? [{ brandId: { in: allowedBrandIds } }]
              : []),
          ],
        },
      ],
    };
    if (mood) where.mood = mood;
    if (source) where.source = source;
    if (brandId) where.AND = [{ OR: [{ brandId: null }, { brandId }] }];

    const tracks = await db.musicTrack.findMany({
      where,
      orderBy: { createdAt: "desc" },
    });
    return NextResponse.json({ tracks });
  } catch (e) {
    console.error("GET /api/music error:", e);
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}

// POST /api/music — Super Admin only: add new track
export async function POST(req: NextRequest) {
  try {
    const me = await getCurrentUser();
    if (!me) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    if (me.role !== "super_admin") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
    const body = await req.json();
    const {
      title,
      artist,
      source,
      mood,
      bpm,
      durationSec,
      energyCurve,
      licenseType,
      attribution,
      commercialUse,
      brandId,
      fileUrl,
      previewUrl,
    } = body;
    if (!title || !source || !mood || !bpm || !durationSec) {
      return NextResponse.json(
        { error: "Title, source, mood, bpm, duration wajib" },
        { status: 400 }
      );
    }
    const track = await db.musicTrack.create({
      data: {
        title,
        artist,
        source,
        mood,
        bpm: parseInt(bpm, 10),
        durationSec: parseInt(durationSec, 10),
        energyCurve: energyCurve || "steady",
        licenseType: licenseType || "Free",
        attribution: attribution || null,
        commercialUse: commercialUse !== false,
        brandId: brandId || null,
        fileUrl,
        previewUrl,
      },
    });
    await logAction(me.id, "add_music", "music", `Track: ${title}`, {
      trackId: track.id,
    });
    return NextResponse.json({ track });
  } catch (e) {
    console.error("POST /api/music error:", e);
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}

// DELETE /api/music?id=... — Super Admin only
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
    await db.musicTrack.delete({ where: { id } });
    await logAction(me.id, "delete_music", "music", `Track ID: ${id}`);
    return NextResponse.json({ ok: true });
  } catch (e) {
    console.error("DELETE /api/music error:", e);
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}
