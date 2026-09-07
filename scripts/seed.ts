// ============================================================
// SEED SCRIPT — Create initial Super Admin & sample data
// Run with: bun run scripts/seed.ts
// ============================================================

import { PrismaClient } from "@prisma/client";
import { PrismaLibSql } from "@prisma/adapter-libsql";
import { config as loadEnv } from "dotenv";

loadEnv();

const dbUrl = process.env.DATABASE_URL || "file:./db/custom.db";
// PrismaLibSql factory accepts { url } config (NOT a libsql client instance)
const libsqlUrl = dbUrl.startsWith("file:") ? dbUrl : `file:${dbUrl}`;
const adapter = new PrismaLibSql({ url: libsqlUrl });
const db = new PrismaClient({ adapter } as ConstructorParameters<typeof PrismaClient>[0]);

// PBKDF2 password hashing (same as src/lib/galay/auth.ts)
const PBKDF2_ITERATIONS = 100_000;
const SALT_LENGTH = 32;
const KEY_LENGTH = 32;

function bufferToHex(buf: ArrayBuffer | Uint8Array): string {
  const bytes = buf instanceof Uint8Array ? buf : new Uint8Array(buf);
  return Array.from(bytes).map((b) => b.toString(16).padStart(2, "0")).join("");
}

async function hashPassword(password: string): Promise<string> {
  const salt = new Uint8Array(SALT_LENGTH);
  crypto.getRandomValues(salt);
  const passwordKey = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(password),
    { name: "PBKDF2" },
    false,
    ["deriveBits"]
  );
  const derivedBits = await crypto.subtle.deriveBits(
    { name: "PBKDF2", salt, iterations: PBKDF2_ITERATIONS, hash: "SHA-256" },
    passwordKey,
    KEY_LENGTH * 8
  );
  return `pbkdf2$${PBKDF2_ITERATIONS}$${bufferToHex(salt)}$${bufferToHex(derivedBits)}`;
}

async function main() {
  console.log("🌱 Seeding Galay database...\n");

  const adminEmail = "admin@galay.local";
  const adminPassword = "GalayAdmin2026!";
  let existing = await db.user.findUnique({ where: { email: adminEmail } });
  if (!existing) {
    const hash = await hashPassword(adminPassword);
    const admin = await db.user.create({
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
    console.log(`✅ Super Admin created: ${adminEmail} / ${adminPassword}`);
    // Create default brand and assign
    const brand = await db.brand.create({
      data: {
        name: "Galay Default",
        slug: "galay-default",
        description: "Default brand untuk testing & demo",
        color: "oklch(0.55 0.22 295)",
      },
    });
    await db.brandAssignment.create({
      data: { userId: admin.id, brandId: brand.id },
    });
    console.log(`✅ Default Brand created & assigned`);

    // Create demo editor
    const editorHash = await hashPassword("EditorGalay2026!");
    const editor = await db.user.create({
      data: {
        email: "editor@galay.local",
        username: "demo_editor",
        name: "Demo Editor",
        passwordHash: editorHash,
        role: "editor",
        status: "active",
        mustChangePwd: false,
      },
    });
    await db.brandAssignment.create({
      data: { userId: editor.id, brandId: brand.id },
    });
    console.log(`✅ Demo Editor created: editor@galay.local / EditorGalay2026!`);
  } else {
    console.log(`ℹ️  Super Admin already exists`);
  }

  // Seed music tracks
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
    const e = await db.musicTrack.findFirst({ where: { title: t.title, source: t.source } });
    if (!e) {
      await db.musicTrack.create({ data: t });
      console.log(`✅ Music: ${t.title}`);
    }
  }
  console.log("\n✅ Seed complete!");
}

main().catch((e) => { console.error(e); process.exit(1); }).finally(async () => { await db.$disconnect(); });
