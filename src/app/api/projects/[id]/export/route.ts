import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getCurrentUser, logAction } from "@/lib/galay/auth";
import { EXPORT_FORMATS } from "@/lib/galay/constants";

// POST /api/projects/[id]/export
// Body: { action: "local" | "auto_upload", formats: string[] }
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
    const body = await req.json();
    const { action, formats } = body as {
      action: "local" | "auto_upload";
      formats: string[];
    };

    // Build export result
    const exportResults: Record<string, unknown> = {};
    for (const formatId of formats) {
      const format = EXPORT_FORMATS.find((f) => f.id === formatId);
      if (!format) continue;
      if (action === "local") {
        exportResults[formatId] = {
          status: "completed",
          url: `/downloads/${id}_${formatId}.mp4`,
          withOverlay: true,
          masterUrl: `/downloads/${id}_${formatId}_master.mp4`,
          completedAt: new Date().toISOString(),
        };
      } else {
        // Simulate auto-upload
        exportResults[formatId] = {
          status: "uploaded",
          platformPostId: `${format.platform}_${Date.now().toString(36)}`,
          overlayApplied: true,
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
