import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getCurrentUser, logAction } from "@/lib/galay/auth";

// POST /api/projects/[id]/clips — add clip to project
export async function POST(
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
    if (project.status !== "stage_2_upload") {
      return NextResponse.json(
        {
          error: `Project sudah di stage ${project.status}. Tidak bisa upload clip lagi.`,
        },
        { status: 400 }
      );
    }
    const body = await req.json();
    const { clips } = body as {
      clips: Array<{
        fileName: string;
        bucket?: string;
        fileUrl?: string;
        fileSize?: number;
        durationMs?: number;
        width?: number;
        height?: number;
      }>;
    };
    if (!Array.isArray(clips) || clips.length === 0) {
      return NextResponse.json({ error: "clips array wajib" }, { status: 400 });
    }
    // Validate each clip
    for (let i = 0; i < clips.length; i++) {
      const c = clips[i];
      if (!c.fileName || typeof c.fileName !== "string" || c.fileName.trim().length === 0) {
        return NextResponse.json(
          { error: `Clip #${i + 1}: fileName wajib diisi` },
          { status: 400 }
        );
      }
      // bucket must be valid for project's upload mode
      if (project.uploadMode === "segmented") {
        if (!["setup", "build", "payoff"].includes(c.bucket || "")) {
          return NextResponse.json(
            {
              error: `Clip #${i + 1}: bucket harus salah satu dari setup/build/payoff (mode segmented)`,
            },
            { status: 400 }
          );
        }
      }
      // durationMs validation — must be positive if provided
      if (c.durationMs !== undefined && c.durationMs !== null) {
        const dur = Number(c.durationMs);
        if (!Number.isFinite(dur) || dur <= 0 || dur > 600000) {
          return NextResponse.json(
            {
              error: `Clip #${i + 1}: durationMs harus antara 1ms dan 600000ms (10 menit)`,
            },
            { status: 400 }
          );
        }
      }
    }
    // Check cut count limits
    const existing = await db.clip.count({ where: { projectId: id } });
    const totalAfter = existing + clips.length;
    if (totalAfter > project.cutCount) {
      return NextResponse.json(
        {
          error: `Melebihi jumlah cut yang ditentukan. Maksimal ${project.cutCount} cut, sudah ada ${existing}, mencoba tambah ${clips.length}.`,
        },
        { status: 400 }
      );
    }
    const created = [];
    for (let i = 0; i < clips.length; i++) {
      const c = clips[i];
      const clip = await db.clip.create({
        data: {
          projectId: id,
          bucket: c.bucket || null,
          order: existing + i,
          fileName: c.fileName.trim(),
          fileUrl: c.fileUrl || null,
          fileSize: c.fileSize || null,
          durationMs: c.durationMs || null,
          width: c.width || null,
          height: c.height || null,
        },
      });
      created.push(clip);
    }
    await logAction(
      me.id,
      "upload_clips",
      "project",
      `Added ${clips.length} clips to ${project.name}`,
      { projectId: id, count: clips.length },
      id
    );
    return NextResponse.json({ clips: created });
  } catch (e) {
    console.error("POST /api/projects/[id]/clips error:", e);
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}

// DELETE /api/projects/[id]/clips?clipId=... — remove single clip
export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const me = await getCurrentUser();
    if (!me) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    const { id } = await params;
    const url = new URL(req.url);
    const clipId = url.searchParams.get("clipId");
    if (!clipId) return NextResponse.json({ error: "clipId wajib" }, { status: 400 });
    const clip = await db.clip.findUnique({ where: { id: clipId } });
    if (!clip || clip.projectId !== id) {
      return NextResponse.json({ error: "Clip not found" }, { status: 404 });
    }
    await db.clip.delete({ where: { id: clipId } });
    return NextResponse.json({ ok: true });
  } catch (e) {
    console.error("DELETE /api/projects/[id]/clips error:", e);
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}
