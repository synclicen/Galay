// ============================================================
// SEED SCRIPT — Create initial Super Admin & sample data
// Run with: bun run scripts/seed.ts
// ============================================================

import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const db = new PrismaClient();

async function main() {
  console.log("🌱 Seeding Galay database...\n");

  // 1. Create Super Admin
  const adminEmail = "admin@galay.local";
  const adminPassword = "GalayAdmin2026!";
  const existing = await db.user.findUnique({
    where: { email: adminEmail },
  });
  if (!existing) {
    const hash = await bcrypt.hash(adminPassword, 12);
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
    console.log(`✅ Super Admin created:`);
    console.log(`   Email: ${adminEmail}`);
    console.log(`   Password: ${adminPassword}`);
    console.log(`   ID: ${admin.id}\n`);
  } else {
    console.log(`ℹ️  Super Admin already exists (${adminEmail})\n`);
  }

  // 2. Create default Brand
  const brandSlug = "galay-default";
  const existingBrand = await db.brand.findUnique({
    where: { slug: brandSlug },
  });
  if (!existingBrand) {
    const brand = await db.brand.create({
      data: {
        name: "Galay Default",
        slug: brandSlug,
        description: "Default brand untuk testing & demo",
        color: "oklch(0.55 0.22 295)",
      },
    });
    console.log(`✅ Default Brand created: ${brand.name} (${brand.id})`);

    // Assign brand to super admin
    const admin = await db.user.findUnique({
      where: { email: adminEmail },
    });
    if (admin) {
      await db.brandAssignment.create({
        data: { userId: admin.id, brandId: brand.id },
      });
      console.log(`✅ Brand assigned to super admin\n`);
    }
  } else {
    console.log(`ℹ️  Default brand already exists\n`);
  }

  // 3. Seed sample music tracks (all from free sources)
  const sampleTracks = [
    {
      title: "Energetic Pop Pulse",
      artist: "Pixabay Collection",
      source: "pixabay",
      mood: "energetic",
      bpm: 128,
      durationSec: 180,
      energyCurve: "drop-driven",
      licenseType: "Pixabay (free commercial)",
      commercialUse: true,
      attribution: null,
    },
    {
      title: "Cinematic Build Up",
      artist: "Mixkit Library",
      source: "mixkit",
      mood: "cinematic",
      bpm: 110,
      durationSec: 165,
      energyCurve: "build-up",
      licenseType: "Mixkit Free License",
      commercialUse: true,
      attribution: null,
    },
    {
      title: "Chill Lo-fi Sunset",
      artist: "FMA CC0",
      source: "fma_cc0",
      mood: "chill",
      bpm: 90,
      durationSec: 210,
      energyCurve: "steady",
      licenseType: "CC0",
      commercialUse: true,
      attribution: null,
    },
    {
      title: "Uplifting Sunrise",
      artist: "Pixabay Collection",
      source: "pixabay",
      mood: "uplifting",
      bpm: 115,
      durationSec: 195,
      energyCurve: "build-up",
      licenseType: "Pixabay (free commercial)",
      commercialUse: true,
      attribution: null,
    },
    {
      title: "Emotional Strings",
      artist: "YouTube Audio Library",
      source: "yt_audio",
      mood: "emotional",
      bpm: 70,
      durationSec: 240,
      energyCurve: "wave",
      licenseType: "YouTube Audio Library",
      commercialUse: true,
      attribution: "Music from YouTube Audio Library",
    },
    {
      title: "TikTok Trending Beat 01",
      artist: "TikTok Commercial Library",
      source: "platform_native",
      mood: "energetic",
      bpm: 140,
      durationSec: 30,
      energyCurve: "drop-driven",
      licenseType: "TikTok Commercial Music Library",
      commercialUse: true,
      attribution: null,
    },
    {
      title: "Reels Vibe Summer",
      artist: "Instagram Sound Collection",
      source: "platform_native",
      mood: "uplifting",
      bpm: 120,
      durationSec: 30,
      energyCurve: "drop-driven",
      licenseType: "Instagram Sound Collection",
      commercialUse: true,
      attribution: null,
    },
    {
      title: "Epic Hero Rise",
      artist: "Mixkit Library",
      source: "mixkit",
      mood: "cinematic",
      bpm: 100,
      durationSec: 220,
      energyCurve: "build-up",
      licenseType: "Mixkit Free License",
      commercialUse: true,
      attribution: null,
    },
    {
      title: "Playful Bounce",
      artist: "Pixabay Collection",
      source: "pixabay",
      mood: "playful",
      bpm: 120,
      durationSec: 150,
      energyCurve: "steady",
      licenseType: "Pixabay (free commercial)",
      commercialUse: true,
      attribution: null,
    },
    {
      title: "Tense Dark Drone",
      artist: "FMA CC0",
      source: "fma_cc0",
      mood: "tense",
      bpm: 110,
      durationSec: 180,
      energyCurve: "wave",
      licenseType: "CC0",
      commercialUse: true,
      attribution: null,
    },
  ];
  for (const track of sampleTracks) {
    const exists = await db.musicTrack.findFirst({
      where: { title: track.title, source: track.source },
    });
    if (!exists) {
      await db.musicTrack.create({ data: track });
      console.log(`✅ Music: ${track.title}`);
    }
  }
  console.log("");

  // 4. Create sample editor (for demo)
  const editorEmail = "editor@galay.local";
  const existingEditor = await db.user.findUnique({
    where: { email: editorEmail },
  });
  if (!existingEditor) {
    const editorHash = await bcrypt.hash("EditorGalay2026!", 12);
    const editor = await db.user.create({
      data: {
        email: editorEmail,
        username: "demo_editor",
        name: "Demo Editor",
        passwordHash: editorHash,
        role: "editor",
        status: "active",
        mustChangePwd: false,
      },
    });
    const defaultBrand = await db.brand.findUnique({
      where: { slug: brandSlug },
    });
    if (defaultBrand) {
      await db.brandAssignment.create({
        data: { userId: editor.id, brandId: defaultBrand.id },
      });
    }
    console.log(`✅ Demo Editor created:`);
    console.log(`   Email: ${editorEmail}`);
    console.log(`   Password: EditorGalay2026!\n`);
  }

  console.log("✅ Seed complete!\n");
  console.log("──────────────────────────────────────");
  console.log("SUPER ADMIN LOGIN:");
  console.log(`  Email:    ${adminEmail}`);
  console.log(`  Password: ${adminPassword}`);
  console.log("──────────────────────────────────────");
  console.log("EDITOR LOGIN (demo):");
  console.log(`  Email:    ${editorEmail}`);
  console.log(`  Password: EditorGalay2026!`);
  console.log("──────────────────────────────────────\n");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await db.$disconnect();
  });
