import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getCurrentUser, logAction } from "@/lib/galay/auth";
import { calculateCuts } from "@/lib/galay/constants";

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
    if (!name || !brandId || !durationSec || !platform || !template || !uploadMode) {
      return NextResponse.json(
        { error: "Semua field wajib diisi" },
        { status: 400 }
      );
    }
    // Verify brand access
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
    const cutCount = calculateCuts(parseInt(durationSec, 10));
    const project = await db.project.create({
      data: {
        name,
        description,
        ownerId: me.id,
        brandId,
        durationSec: parseInt(durationSec, 10),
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
      { projectId: project.id, durationSec, platform, template },
      project.id
    );
    return NextResponse.json({ project });
  } catch (e) {
    console.error("POST /api/projects error:", e);
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}
