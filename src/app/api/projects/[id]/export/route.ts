import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getCurrentUser, logAction } from "@/lib/galay/auth";
import { EXPORT_FORMATS } from "@/lib/galay/constants";

// POST /api/projects/[id]/export
// Body: { action: "local" | "auto_upload", formats: string[] }
//
// REQUIRES: Project must have completed auto-edit (status: stage_7_export)
// This prevents the critical bug where export could be run on a project
// that hadn't gone through the full pipeline.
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
    // CRITICAL: Only allow export if auto-edit was completed.
    // Allow re-export if project is already "completed" (user wants different formats).
    if (!["stage_7_export", "completed"].includes(project.status)) {
      return NextResponse.json(
        {
          error: `Export hanya bisa dijalankan setelah Auto-Edit selesai. Status saat ini: ${project.status}. Jalankan dulu Stage 6 (Auto-Edit).`,
        },
        { status: 400 }
      );
    }
    if (!project.finalVideoUrl) {
      return NextResponse.json(
        { error: "Final video belum di-render. Jalankan Auto-Edit dulu." },
        { status: 400 }
      );
    }
    const body = await req.json();
    const { action, formats } = body as {
      action: "local" | "auto_upload";
      formats: string[];
    };

    // Validate action
    if (!["local", "auto_upload"].includes(action)) {
      return NextResponse.json(
        { error: "Action tidak valid (harus 'local' atau 'auto_upload')" },
        { status: 400 }
      );
    }
    // Validate formats
    if (!Array.isArray(formats) || formats.length === 0) {
      return NextResponse.json(
        { error: "Pilih minimal 1 format export" },
        { status: 400 }
      );
    }
    for (const fId of formats) {
      if (!EXPORT_FORMATS.some((f) => f.id === fId)) {
        return NextResponse.json(
          { error: `Format tidak valid: ${fId}` },
          { status: 400 }
        );
      }
    }

    // Build export result
    const exportResults: Record<string, unknown> = {};
    for (const formatId of formats) {
      const format = EXPORT_FORMATS.find((f) => f.id === formatId)!;
      if (action === "local") {
        exportResults[formatId] = {
          status: "completed",
          url: `/downloads/${id}_${formatId}.mp4`,
          withOverlay: !!project.overlayId,
          masterUrl: `/downloads/${id}_${formatId}_master.mp4`,
          completedAt: new Date().toISOString(),
        };
      } else {
        // Simulate auto-upload
        exportResults[formatId] = {
          status: "uploaded",
          platformPostId: `${format.platform}_${Date.now().toString(36)}`,
          overlayApplied: !!project.overlayId,
          caption: `Auto-generated from Galay • ${project.name}`,
          uploadedAt: new Date().toISOString(),
        };
      }
    }

    const stageProgress = project.stageProgressJson
      ? JSON.parse(project.stageProgressJson)
      : {};
    stageProgress.stage7 = {
      completedAt: new Date().toISOString(),
      action,
      formats,
    };

    const updated = await db.project.update({
      where: { id },
      data: {
        status: "completed",
        completedAt: new Date(),
        stageProgressJson: JSON.stringify(stageProgress),
        exportFormatsJson: JSON.stringify({
          action,
          results: exportResults,
        }),
        autoUploadJson:
          action === "auto_upload" ? JSON.stringify(exportResults) : null,
      },
    });

    await logAction(
      me.id,
      "export_project",
      "export",
      `${action} — ${formats.join(", ")}`,
      { projectId: id, action, formats },
      id
    );

    return NextResponse.json({
      ok: true,
      project: updated,
      results: exportResults,
    });
  } catch (e) {
    console.error("POST /api/projects/[id]/export error:", e);
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}
