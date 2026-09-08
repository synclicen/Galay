import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getCurrentUser, logAction } from "@/lib/galay/auth";
import { getPlatform, NARRATIVE_BUCKETS } from "@/lib/galay/constants";

// ============================================================
// AUTO-EDIT ENGINE (Simulated)
// ============================================================
// Production version akan:
// 1. Score setiap detik dari clean region (5-tier indicator)
// 2. Pilih window 2s dengan skor tertinggi per clip
// 3. Build hook dari Payoff segment (highest emotion)
// 4. Arrange Setup → Build → Payoff
// 5. Beat-sync to music BPM
// 6. Apply transitions, color grade, overlay
// 7. Render multi-format output
//
// Disini: simulate selection deterministic.

function hashString(s: string): number {
  let h = 0;
  for (let i = 0; i < s.length; i++) {
    h = (h << 5) - h + s.charCodeAt(i);
    h |= 0;
  }
  return Math.abs(h);
}

function pseudoRandom(seed: number): number {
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

// POST /api/projects/[id]/autoedit — run auto-edit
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
      include: { clips: true, musicTrack: true, brand: { include: { overlays: true } } },
    });
    if (!project) {
      return NextResponse.json({ error: "Project not found" }, { status: 404 });
    }
    if (me.role !== "super_admin" && project.ownerId !== me.id) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
    if (!project.musicTrackId) {
      return NextResponse.json(
        { error: "Pilih music track dulu di Stage 5" },
        { status: 400 }
      );
    }

    const platform = getPlatform(project.platform as never);
    if (!platform) {
      return NextResponse.json({ error: "Invalid platform" }, { status: 400 });
    }

    const pacingMs = Math.round(platform.pacing * 1000);

    // Filter only reviewed/accepted clips (status != rejected)
    const usableClips = project.clips.filter((c) => c.status !== "rejected");
    if (usableClips.length === 0) {
      return NextResponse.json(
        { error: "Tidak ada clip yang bisa dipakai (semua rejected?)" },
        { status: 400 }
      );
    }

    // Determine clip order based on upload mode
    let orderedClips;
    if (project.uploadMode === "segmented") {
      // Order: hook (best from payoff) → setup → build → payoff (rest)
      const byBucket = {
        setup: usableClips.filter((c) => c.bucket === "setup"),
        build: usableClips.filter((c) => c.bucket === "build"),
        payoff: usableClips.filter((c) => c.bucket === "payoff"),
      };
      // Pick hook = highest score from payoff
      const payoffSorted = [...byBucket.payoff].sort(
        (a, b) => (b.qualityScore || 0) - (a.qualityScore || 0)
      );
      const hook = payoffSorted[0];
      const restPayoff = payoffSorted.slice(1);
      orderedClips = [
        ...(hook ? [hook] : []),
        ...byBucket.setup,
        ...byBucket.build,
        ...restPayoff,
      ];
    } else {
      // Free mode: sort by quality desc (best first as hook)
      orderedClips = [...usableClips].sort(
        (a, b) => (b.qualityScore || 0) - (a.qualityScore || 0)
      );
    }

    // Select window per clip
    let cumulativeMs = 0;
    const selectedClips = [];
    for (const clip of orderedClips) {
      if (cumulativeMs >= project.durationSec * 1000) break;
      const cleanStart = clip.cleanStartMs ?? 0;
      const cleanEnd = clip.cleanEndMs ?? clip.durationMs ?? 5000;
      const cleanDuration = cleanEnd - cleanStart;

      // Pseudo-random offset within clean region
      const seed = hashString(clip.id + "select");
      const rand = pseudoRandom(seed);
      const maxOffset = Math.max(0, cleanDuration - pacingMs);
      const offset = Math.floor(rand() * (maxOffset + 1));
      const selectedStart = cleanStart + offset;
      const selectedEnd = Math.min(selectedStart + pacingMs, cleanEnd);
      const actualPacing = selectedEnd - selectedStart;

      // Final score (combine quality with bucket bonus)
      let bucketBonus = 0;
      if (clip.bucket === "payoff") bucketBonus = 5;
      if (clip.bucket === "build") bucketBonus = 3;
      const finalScore = Math.min(
        100,
        Math.round((clip.qualityScore || 50) + bucketBonus + rand() * 8)
      );

      await db.clip.update({
        where: { id: clip.id },
        data: {
          selectedStartMs: selectedStart,
          selectedEndMs: selectedEnd,
          finalScore,
          status: "selected",
        },
      });

      selectedClips.push({
        clipId: clip.id,
        bucket: clip.bucket,
        selectedStartMs: selectedStart,
        selectedEndMs: selectedEnd,
        pacingMs: actualPacing,
        finalScore,
      });
      cumulativeMs += actualPacing;
    }

    // Determine hook
    const hookClip = selectedClips[0] || null;

    // Determine overlay (auto-select by platform)
    const overlay = project.brand.overlays.find(
      (o) => o.platform === project.platform
    );

    // Update project status
    const stageProgress = project.stageProgressJson
      ? JSON.parse(project.stageProgressJson)
      : {};
    stageProgress.stage6 = {
      completedAt: new Date().toISOString(),
      clipsSelected: selectedClips.length,
      totalPacingMs: cumulativeMs,
      hookClipId: hookClip?.clipId || null,
      overlayApplied: !!overlay,
    };

    const updated = await db.project.update({
      where: { id },
      data: {
        status: "stage_7_export",
        stageProgressJson: JSON.stringify(stageProgress),
        finalDurationMs: cumulativeMs,
        hookClipId: hookClip?.clipId || null,
        overlayId: overlay?.id || null,
        finalVideoUrl: `/rendered/${id}_preview.mp4`, // simulated URL
      },
    });

    await logAction(
      me.id,
      "autoedit_complete",
      "project",
      `Selected ${selectedClips.length} clips, total ${cumulativeMs}ms`,
      {
        projectId: id,
        clipsSelected: selectedClips.length,
        hookClipId: hookClip?.clipId,
      },
      id
    );

    return NextResponse.json({
      ok: true,
      project: updated,
      selectedClips,
      hookClip,
      overlay,
      totalDurationMs: cumulativeMs,
    });
  } catch (e) {
    console.error("POST /api/projects/[id]/autoedit error:", e);
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}
