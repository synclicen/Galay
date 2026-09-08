import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getCurrentUser, logAction } from "@/lib/galay/auth";
import {
  calculateCuts,
  DURATION_PRESETS,
  PLATFORMS,
  TEMPLATES,
  UPLOAD_MODES,
} from "@/lib/galay/constants";

// GET /api/projects — list user's projects (super_admin sees all)
export async function GET() {
  try {
    const me = await getCurrentUser();
    if (!me) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    const where = me.role === "super_admin" ? {} : { ownerId: me.id };
    const projects = await db.project.findMany({
      where,
      include: {
        brand: { select: { id: true, name: true, color: true } },
        musicTrack: { select: { id: true, title: true, bpm: true } },
        _count: { select: { clips: true } },
      },
      orderBy: { updatedAt: "desc" },
    });
    return NextResponse.json({ projects });
  } catch (e) {
    console.error("GET /api/projects error:", e);
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}

// POST /api/projects — create new project (Stage 1)
export async function POST(req: NextRequest) {
  try {
    const me = await getCurrentUser();
    if (!me) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    if (me.role === "viewer") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
    const body = await req.json();
    const { name, description, brandId, durationSec, platform, template, uploadMode } =
      body;

    // --- Validation ---
    if (!name || typeof name !== "string" || name.trim().length === 0) {
      return NextResponse.json({ error: "Nama project wajib diisi" }, { status: 400 });
    }
    if (!brandId || typeof brandId !== "string") {
      return NextResponse.json({ error: "Brand wajib dipilih" }, { status: 400 });
    }
    const duration = parseInt(durationSec, 10);
    if (!Number.isFinite(duration)) {
      return NextResponse.json(
        { error: "Durasi harus berupa angka" },
        { status: 400 }
      );
    }
    if (!DURATION_PRESETS.some((p) => p.value === duration)) {
      return NextResponse.json(
        {
          error: `Durasi tidak valid. Pilihan: ${DURATION_PRESETS.map((p) => p.value).join(", ")} detik`,
        },
        { status: 400 }
      );
    }
    if (!PLATFORMS.some((p) => p.id === platform)) {
      return NextResponse.json(
        { error: "Platform tidak valid" },
        { status: 400 }
      );
    }
    if (!TEMPLATES.some((t) => t.id === template)) {
      return NextResponse.json(
        { error: "Template tidak valid" },
        { status: 400 }
      );
    }
    if (!UPLOAD_MODES.some((m) => m.id === uploadMode)) {
      return NextResponse.json(
        { error: "Upload mode tidak valid" },
        { status: 400 }
      );
    }

    // Verify brand exists & user has access
    const brand = await db.brand.findUnique({ where: { id: brandId } });
    if (!brand) {
      return NextResponse.json(
        { error: "Brand tidak ditemukan" },
        { status: 404 }
      );
    }
    if (me.role !== "super_admin") {
      const assigned = await db.brandAssignment.findUnique({
        where: { userId_brandId: { userId: me.id, brandId } },
      });
      if (!assigned) {
        return NextResponse.json(
          { error: "Anda tidak punya akses ke brand ini" },
          { status: 403 }
        );
      }
    }

    const cutCount = calculateCuts(duration);
    const project = await db.project.create({
      data: {
        name: name.trim(),
        description: description || null,
        ownerId: me.id,
        brandId,
        durationSec: duration,
        cutCount,
        platform,
        template,
        uploadMode,
        status: "stage_2_upload",
        stageProgressJson: JSON.stringify({ stage1: { completedAt: new Date().toISOString() } }),
      },
      include: { brand: true },
    });
    await logAction(
      me.id,
      "create_project",
      "project",
      `Project: ${name}`,
      { projectId: project.id, durationSec: duration, platform, template },
      project.id
    );
    return NextResponse.json({ project });
  } catch (e) {
    console.error("POST /api/projects error:", e);
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}
