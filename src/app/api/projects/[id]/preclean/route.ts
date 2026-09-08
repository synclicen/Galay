import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getCurrentUser, logAction } from "@/lib/galay/auth";
import { PRECLEAN_CHECKS } from "@/lib/galay/constants";

// ============================================================
// PRE-CLEAN ENGINE (Simulated)
// ============================================================
// In production, ini akan call FFmpeg + ML models untuk:
// - Detect black frames
// - Detect silent zones
// - Detect motion onset (trim pre-roll)
// - Detect action end (trim post-roll)
// - Detect duplicate takes
// - Detect shake severity
//
// Disini kita simulate dengan deterministic pseudo-random scores
// based on clip metadata (fileName hash) supaya konsisten.

function hashString(s: string): number {
  let h = 0;
  for (let i = 0; i < s.length; i++) {
    h = (h << 5) - h + s.charCodeAt(i);
    h |= 0;
  }
  return Math.abs(h);
}

function pseudoRandom(seed: number): number {
  // Mulberry32
  let a = seed;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

async function cleanClip(clipId: string) {
  const clip = await db.clip.findUnique({ where: { id: clipId } });
  if (!clip) return;
  const seed = hashString(clip.id + clip.fileName);
  const rand = pseudoRandom(seed);

  // Simulate raw duration: 4000-7000ms
  // NOTE: If clip has invalid durationMs (e.g. negative from legacy data),
  // fall back to default range. Validation at upload prevents this for new clips.
  let rawDuration = clip.durationMs && clip.durationMs > 1000
    ? clip.durationMs
    : Math.floor(4000 + rand() * 3000);
  // Clamp to sane bounds
  rawDuration = Math.max(1000, Math.min(rawDuration, 600000));
  const rawStartMs = 0;
  const rawEndMs = rawDuration;

  // Pre-roll excess: 800-1800ms (will be trimmed) — capped at 30% of raw duration
  const preRollExcess = Math.min(
    Math.floor(800 + rand() * 1000),
    Math.floor(rawDuration * 0.3)
  );
  // Post-roll excess: 800-1500ms — capped at 30% of raw duration
  const postRollExcess = Math.min(
    Math.floor(800 + rand() * 700),
    Math.floor(rawDuration * 0.3)
  );

  // Clean region — guaranteed to be within [rawStartMs, rawEndMs]
  const cleanStartMs = Math.max(rawStartMs, rawStartMs + preRollExcess);
  const cleanEndMs = Math.min(rawEndMs, rawEndMs - postRollExcess);
  // Ensure cleanEnd > cleanStart (minimum 200ms usable region)
  const safeCleanEnd = cleanEndMs > cleanStartMs + 200
    ? cleanEndMs
    : cleanStartMs + 200;
  const cleanDuration = safeCleanEnd - cleanStartMs;

  // Quality score (deterministic, 0-100)
  const qualityScore = Math.round(45 + rand() * 50);

  // Flagged issues (random subset)
  const allIssues = ["shake", "blur", "noise", "low_exposure", "duplicate_take"];
  const flaggedIssues: string[] = [];
  for (const issue of allIssues) {
    if (rand() < 0.18) flaggedIssues.push(issue);
  }

  // Status
  let status = "cleaned";
  if (qualityScore < 55 || cleanDuration < 1500) {
    status = "flagged";
  }

  await db.clip.update({
    where: { id: clipId },
    data: {
      rawStartMs,
      rawEndMs,
      cleanStartMs,
      cleanEndMs: safeCleanEnd,
      qualityScore,
      flaggedIssues: JSON.stringify(flaggedIssues),
      status,
    },
  });

  return { cleanStartMs, cleanEndMs: safeCleanEnd, qualityScore, flaggedIssues, status };
}

// POST /api/projects/[id]/preclean — run pre-clean on all clips
export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const me = await getCurrentUser();
    if (!me) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    const { id } = await params;
    const project = await db.project.findUnique({
      where: { id },
      include: { clips: true },
    });
    if (!project) {
      return NextResponse.json({ error: "Project not found" }, { status: 404 });
    }
    if (me.role !== "super_admin" && project.ownerId !== me.id) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
    if (project.clips.length === 0) {
      return NextResponse.json(
        { error: "Belum ada clip di project ini" },
        { status: 400 }
      );
    }

    const results = [];
    for (const clip of project.clips) {
      const result = await cleanClip(clip.id);
      results.push({ clipId: clip.id, ...result });
    }

    // Update project status to stage_4_review
    const stageProgress = project.stageProgressJson
      ? JSON.parse(project.stageProgressJson)
      : {};
    stageProgress.stage3 = {
      completedAt: new Date().toISOString(),
      checksRun: PRECLEAN_CHECKS.length,
      clipsCleaned: results.length,
    };

    await db.project.update({
      where: { id },
      data: {
        status: "stage_4_review",
        stageProgressJson: JSON.stringify(stageProgress),
      },
    });

    await logAction(
      me.id,
      "preclean_complete",
      "project",
      `Cleaned ${results.length} clips`,
      { projectId: id, clipsCleaned: results.length },
      id
    );

    return NextResponse.json({
      ok: true,
      clipsCleaned: results.length,
      results,
    });
  } catch (e) {
    console.error("POST /api/projects/[id]/preclean error:", e);
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}
