import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { hashPassword } from "@/lib/galay/auth";
import { logAction } from "@/lib/galay/auth";

// POST /api/seed — Initialize production D1 database with default admin, brand, music.
// This endpoint is idempotent and can only be called once successfully (it skips
// data that already exists). After initial seeding, change the admin password.
//
// IMPORTANT: Restrict to first-run only. After successful seed, this endpoint
// will refuse to run again unless ?force=true is provided.

export async function POST(req: NextRequest) {
  const url = new URL(req.url);
  const force = url.searchParams.get("force") === "true";

  try {
    // Check existing users
    const existingUsers = await db.user.count();
    if (existingUsers > 0 && !force) {
      return NextResponse.json(
        {
          error:
            "Database already seeded. Use ?force=true to re-seed (will not duplicate).",
          existingUsers,
        },
        { status: 409 }
      );
    }

    const results = {
      admin: null as null | { email: string; tempPassword: string },
      brand: null as null | { name: string; slug: string },
      musicTracks: 0,
      editor: null as null | { email: string; tempPassword: string },
    };

    // 1. Create or get default brand
    let brand = await db.brand.findUnique({
      where: { slug: "galay-default" },
    });
    if (!brand) {
      brand = await db.brand.create({
        data: {
          name: "Galay Default",
          slug: "galay-default",
          description: "Default brand untuk testing & demo",
          color: "oklch(0.55 0.22 295)",
        },
      });
      results.brand = { name: brand.name, slug: brand.slug };
    }

    // 2. Create or get super admin
    const adminEmail = "admin@galay.local";
    let admin = await db.user.findUnique({ where: { email: adminEmail } });
    if (!admin) {
      const tempPassword = "GalayAdmin2026!";
      const hash = await hashPassword(tempPassword);
      admin = await db.user.create({
        data: {
          email: adminEmail,
          username: "superadmin",
          name: "Galay Super Admin",
          passwordHash: hash,
          role: "super_admin",
          status: "active",
          mustChangePwd: false,
        },
      });
      await db.brandAssignment.create({
        data: { userId: admin.id, brandId: brand.id },
      });
      results.admin = { email: adminEmail, tempPassword };
    }

    // 3. Create or get demo editor
    const editorEmail = "editor@galay.local";
    let editor = await db.user.findUnique({ where: { email: editorEmail } });
    if (!editor) {
      const tempPassword = "EditorGalay2026!";
      const hash = await hashPassword(tempPassword);
      editor = await db.user.create({
        data: {
          email: editorEmail,
          username: "demo_editor",
          name: "Demo Editor",
          passwordHash: hash,
          role: "editor",
          status: "active",
          mustChangePwd: false,
        },
      });
      await db.brandAssignment.create({
        data: { userId: editor.id, brandId: brand.id },
      });
      results.editor = { email: editorEmail, tempPassword };
    }

    // 4. Seed music tracks (only if none exist)
    const existingTracks = await db.musicTrack.count();
    if (existingTracks === 0) {
      const tracks = [
        { title: "Energetic Pop Pulse", artist: "Pixabay Collection", source: "pixabay", mood: "energetic", bpm: 128, durationSec: 180, energyCurve: "drop-driven", licenseType: "Pixabay (free commercial)" },
        { title: "Cinematic Build Up", artist: "Mixkit Library", source: "mixkit", mood: "cinematic", bpm: 110, durationSec: 165, energyCurve: "build-up", licenseType: "Mixkit Free License" },
        { title: "Chill Lo-fi Sunset", artist: "FMA CC0", source: "fma_cc0", mood: "chill", bpm: 90, durationSec: 210, energyCurve: "steady", licenseType: "CC0" },
        { title: "Uplifting Sunrise", artist: "Pixabay Collection", source: "pixabay", mood: "uplifting", bpm: 115, durationSec: 195, energyCurve: "build-up", licenseType: "Pixabay (free commercial)" },
        { title: "Emotional Strings", artist: "YouTube Audio Library", source: "yt_audio", mood: "emotional", bpm: 70, durationSec: 240, energyCurve: "wave", licenseType: "YouTube Audio Library", attribution: "Music from YouTube Audio Library" },
        { title: "TikTok Trending Beat 01", artist: "TikTok Commercial Library", source: "platform_native", mood: "energetic", bpm: 140, durationSec: 30, energyCurve: "drop-driven", licenseType: "TikTok Commercial Music Library" },
        { title: "Reels Vibe Summer", artist: "Instagram Sound Collection", source: "platform_native", mood: "uplifting", bpm: 120, durationSec: 30, energyCurve: "drop-driven", licenseType: "Instagram Sound Collection" },
        { title: "Epic Hero Rise", artist: "Mixkit Library", source: "mixkit", mood: "cinematic", bpm: 100, durationSec: 220, energyCurve: "build-up", licenseType: "Mixkit Free License" },
        { title: "Playful Bounce", artist: "Pixabay Collection", source: "pixabay", mood: "playful", bpm: 120, durationSec: 150, energyCurve: "steady", licenseType: "Pixabay (free commercial)" },
        { title: "Tense Dark Drone", artist: "FMA CC0", source: "fma_cc0", mood: "tense", bpm: 110, durationSec: 180, energyCurve: "wave", licenseType: "CC0" },
      ];
      for (const t of tracks) {
        await db.musicTrack.create({ data: t });
        results.musicTracks++;
      }
    }

    await logAction(
      admin?.id || null,
      "system_seed",
      "admin",
      "Database seeded via /api/seed"
    );

    return NextResponse.json({
      ok: true,
      results,
      message: results.admin
        ? "Database seeded. Login with admin@galay.local / GalayAdmin2026!"
        : "Database already had admin. Music tracks seeded if needed.",
    });
  } catch (e) {
    console.error("Seed error:", e);
    return NextResponse.json(
      {
        error: "Seed failed",
        detail: e instanceof Error ? e.message : String(e),
      },
      { status: 500 }
    );
  }
}
