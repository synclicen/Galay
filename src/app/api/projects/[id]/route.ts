import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getCurrentUser, logAction } from "@/lib/galay/auth";

// GET /api/projects/[id] — get single project
export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const me = await getCurrentUser();
    if (!me) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    const { id } = await params;
    const project = await db.project.findUnique({
      where: { id },
      include: {
        brand: true,
        musicTrack: true,
        clips: { orderBy: { order: "asc" } },
      },
    });
    if (!project) {
      return NextResponse.json({ error: "Project not found" }, { status: 404 });
    }
    if (me.role !== "super_admin" && project.ownerId !== me.id) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
    return NextResponse.json({ project });
  } catch (e) {
    console.error("GET /api/projects/[id] error:", e);
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}

// PATCH /api/projects/[id] — update project (stage transitions, music selection, etc.)
export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const me = await getCurrentUser();
    if (!me) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    const { id } = await params;
    const project = await db.project.findUnique({ where: { id } });
    if (!project) {
      return NextResponse.json({ error: "Project not found" }, { status: 404 });
    }
    if (me.role !== "super_admin" && project.ownerId !== me.id) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
    const body = await req.json();
    const allowedFields = [
      "name",
      "description",
      "status",
      "musicTrackId",
      "overlayId",
      "stageProgressJson",
      "finalVideoUrl",
      "finalDurationMs",
      "hookClipId",
      "exportFormatsJson",
      "autoUploadJson",
      "completedAt",
    ];
    const data: Record<string, unknown> = {};
    for (const f of allowedFields) {
      if (body[f] !== undefined) data[f] = body[f];
    }
    const updated = await db.project.update({
      where: { id },
      data,
      include: { brand: true, musicTrack: true },
    });
    if (body.status && body.status !== project.status) {
      await logAction(
        me.id,
        "project_stage_change",
        "project",
        `${project.status} → ${body.status}`,
        { projectId: id },
        id
      );
    }
    return NextResponse.json({ project: updated });
  } catch (e) {
    console.error("PATCH /api/projects/[id] error:", e);
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}

// DELETE /api/projects/[id]
export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const me = await getCurrentUser();
    if (!me) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    const { id } = await params;
    const project = await db.project.findUnique({ where: { id } });
    if (!project) {
      return NextResponse.json({ error: "Project not found" }, { status: 404 });
    }
    if (me.role !== "super_admin" && project.ownerId !== me.id) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
    await db.project.delete({ where: { id } });
    await logAction(me.id, "delete_project", "project", `ID: ${id}`, {}, id);
    return NextResponse.json({ ok: true });
  } catch (e) {
    console.error("DELETE /api/projects/[id] error:", e);
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}
