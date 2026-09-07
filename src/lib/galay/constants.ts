// ============================================================
// GALAY SYSTEM CONSTANTS
// Berisi semua aturan sistem yang sudah didiskusikan & disepakati
// ============================================================

export const GALAY_NAME = "Galay";
export const GALAY_TAGLINE = "Gas sampai Overlay";

// ----- WORKFLOW STAGES -----
export const PROJECT_STAGES = [
  { id: 1, key: "create", label: "Create Project", short: "Create" },
  { id: 2, key: "upload", label: "Upload Clips", short: "Upload" },
  { id: 3, key: "preclean", label: "Pre-Clean", short: "Clean" },
  { id: 4, key: "review", label: "Review Clips", short: "Review" },
  { id: 5, key: "music", label: "Select Music", short: "Music" },
  { id: 6, key: "autoedit", label: "Auto-Edit", short: "Edit" },
  { id: 7, key: "export", label: "Review & Export", short: "Export" },
] as const;

export type StageKey = (typeof PROJECT_STAGES)[number]["key"];

// ----- DURATION PRESETS (detik) -----
export const DURATION_PRESETS = [
  { value: 15, label: "15 detik", cuts: 8, note: "TikTok super pendek" },
  { value: 30, label: "30 detik", cuts: 15, note: "Anchor utama (Reels/Shorts/TikTok)" },
  { value: 45, label: "45 detik", cuts: 22, note: "Medium engagement" },
  { value: 60, label: "60 detik", cuts: 30, note: "IG Feed / YouTube short" },
  { value: 90, label: "90 detik", cuts: 45, note: "YouTube medium" },
  { value: 120, label: "120 detik", cuts: 60, note: "YouTube long teaser" },
  { value: 180, label: "180 detik", cuts: 90, note: "Brand film pendek" },
] as const;

// ----- PLATFORM DEFINITIONS -----
export const PLATFORMS = [
  {
    id: "tiktok",
    name: "TikTok",
    aspect: "9:16",
    resolution: "1080×1920",
    pacing: 1.5,
    pacingLabel: "1.5s / cut",
    color: "oklch(0.65 0.22 295)",
    icon: "🎵",
    safeZone: { top: 200, bottom: 300 },
  },
  {
    id: "reels",
    name: "Instagram Reels",
    aspect: "9:16",
    resolution: "1080×1920",
    pacing: 2.0,
    pacingLabel: "2.0s / cut",
    color: "oklch(0.70 0.18 320)",
    icon: "📸",
    safeZone: { top: 150, bottom: 350 },
  },
  {
    id: "shorts",
    name: "YouTube Shorts",
    aspect: "9:16",
    resolution: "1080×1920",
    pacing: 1.5,
    pacingLabel: "1.5s / cut",
    color: "oklch(0.55 0.20 0)",
    icon: "▶️",
    safeZone: { top: 100, bottom: 250 },
  },
  {
    id: "igfeed",
    name: "Instagram Feed",
    aspect: "1:1",
    resolution: "1080×1080",
    pacing: 3.0,
    pacingLabel: "3.0s / cut",
    color: "oklch(0.65 0.18 320)",
    icon: "🖼️",
    safeZone: { top: 50, bottom: 50 },
  },
  {
    id: "youtube",
    name: "YouTube",
    aspect: "16:9",
    resolution: "1920×1080",
    pacing: 4.0,
    pacingLabel: "4.0s / cut",
    color: "oklch(0.55 0.20 0)",
    icon: "🎥",
    safeZone: { top: 0, bottom: 100 },
  },
] as const;

export type PlatformId = (typeof PLATFORMS)[number]["id"];

// ----- TEMPLATES -----
export const TEMPLATES = [
  {
    id: "highlight",
    name: "Highlight",
    description: "Cepat, action-driven. Cocok untuk event, product launch, sports.",
    captureDuration: 5,
    captureRange: [4, 6] as [number, number],
    mantra: "1-2-3 SIAP — 1-2-3 AKSI — 1-2-3 TAHAN",
    energyCurve: "drop-driven",
    beatSheet: ["Hook", "Highlight", "Recap"],
  },
  {
    id: "story",
    name: "Story",
    description: "Narrative, storytelling. Cocok untuk BTS, documentary, brand story.",
    captureDuration: 6,
    captureRange: [5, 7] as [number, number],
    mantra: "1-2-3 SIAP — 1-2-3 AKSI — 1-2-3 TAHAN",
    energyCurve: "build-up",
    beatSheet: ["Setup", "Build", "Payoff"],
  },
] as const;

export type TemplateId = "highlight" | "story";

// ----- UPLOAD MODES -----
export const UPLOAD_MODES = [
  {
    id: "segmented",
    name: "Segmented (5+5+5)",
    description:
      "Klip dikelompokkan: Setup → Build → Payoff. Sistem ambil hook dari Payoff.",
    recommended: true,
  },
  {
    id: "free",
    name: "Free Upload",
    description: "15 klip bebas. Sistem auto-kategorikan & smart reorder.",
    recommended: false,
  },
] as const;

export type UploadMode = "segmented" | "free";

// ----- NARRATIVE BUCKETS (Segmented Mode) -----
export const NARRATIVE_BUCKETS = [
  {
    id: "setup",
    name: "Setup",
    label: "Establish Context",
    description: "Gedung, ruangan, persiapan panitia, dekorasi, signage",
    color: "oklch(0.55 0.18 295)",
    icon: "🏛️",
    cutsRequired: 5,
  },
  {
    id: "build",
    name: "Build",
    label: "Main Event",
    description: "Speaker di panggung, audiens, aksi inti, momen formal",
    color: "oklch(0.78 0.15 88)",
    icon: "🎬",
    cutsRequired: 5,
  },
  {
    id: "payoff",
    name: "Payoff",
    label: "Emotional Moment",
    description: "Reaksi, behind the scene, detail emosi, ekspresi, closing",
    color: "oklch(0.75 0.02 280)",
    icon: "✨",
    cutsRequired: 5,
  },
] as const;

export type BucketId = "setup" | "build" | "payoff";

// ----- AUTO-EDITOR INDICATORS (5-Tier Scoring) -----
export const AUTO_EDIT_INDICATORS = [
  {
    tier: 1,
    name: "Visual Quality",
    items: ["Sharpness/Focus", "Stability", "Exposure", "Color Vibrancy"],
    color: "oklch(0.55 0.22 295)",
  },
  {
    tier: 2,
    name: "Content Analysis",
    items: ["Face Detection", "Emotion Recognition", "Subject Tracking", "Action Detection"],
    color: "oklch(0.78 0.15 88)",
  },
  {
    tier: 3,
    name: "Audio Analysis",
    items: ["Speech Detection", "Volume Peak", "Beat Alignment", "Noise Floor"],
    color: "oklch(0.75 0.02 280)",
  },
  {
    tier: 4,
    name: "Composition",
    items: ["Rule of Thirds", "Headroom", "Leading Lines", "Color Harmony"],
    color: "oklch(0.65 0.18 320)",
  },
  {
    tier: 5,
    name: "Contextual",
    items: ["Diversity Score", "Scene Coverage", "Pacing Potential"],
    color: "oklch(0.60 0.15 250)",
  },
] as const;

// ----- ROLES -----
export const ROLES = [
  {
    id: "super_admin",
    name: "Super Admin",
    description: "Akses penuh. Hanya role ini yang bisa membuat akun editor.",
    color: "oklch(0.78 0.15 88)",
    badge: "👑",
  },
  {
    id: "editor",
    name: "Editor",
    description: "Akses produksi. Buat project, upload, edit, export.",
    color: "oklch(0.55 0.22 295)",
    badge: "🎬",
  },
  {
    id: "viewer",
    name: "Viewer",
    description: "Read-only. Lihat project yang di-share, download, comment.",
    color: "oklch(0.75 0.02 280)",
    badge: "👁️",
  },
] as const;

export type RoleId = "super_admin" | "editor" | "viewer";

// ----- MUSIC LIBRARY (Free Sources Only) -----
export const MUSIC_SOURCES = [
  {
    id: "platform_native",
    name: "Platform-Native",
    description: "Trending sounds resmi TikTok/Reels/Shorts. Paling aman, boost reach.",
    license: "Free (official)",
    attribution: false,
    risk: "Zero",
  },
  {
    id: "pixabay",
    name: "Pixabay Music",
    description: "Library besar, free untuk komersial, tanpa attribution.",
    license: "Pixabay (CC0-like)",
    attribution: false,
    risk: "Zero",
  },
  {
    id: "mixkit",
    name: "Mixkit Music",
    description: "Curated tracks, free untuk komersial, tanpa attribution.",
    license: "Mixkit Free",
    attribution: false,
    risk: "Zero",
  },
  {
    id: "fma_cc0",
    name: "Free Music Archive (CC0)",
    description: "Tracks public domain. Filter CC0 saja untuk zero attribution.",
    license: "CC0",
    attribution: false,
    risk: "Low (verify per track)",
  },
  {
    id: "yt_audio",
    name: "YouTube Audio Library",
    description: "Free untuk komersial & monetisasi. Attribution optional per track.",
    license: "YouTube Audio Library",
    attribution: true,
    risk: "Zero",
  },
] as const;

export const MUSIC_MOODS = [
  { id: "energetic", name: "Energetic / Hype", bpmRange: [120, 140], color: "oklch(0.65 0.22 25)" },
  { id: "uplifting", name: "Uplifting / Positive", bpmRange: [100, 120], color: "oklch(0.78 0.15 88)" },
  { id: "chill", name: "Chill / Lo-fi", bpmRange: [80, 100], color: "oklch(0.60 0.12 200)" },
  { id: "cinematic", name: "Cinematic / Epic", bpmRange: [90, 110], color: "oklch(0.55 0.18 295)" },
  { id: "emotional", name: "Emotional / Sentimental", bpmRange: [60, 80], color: "oklch(0.65 0.18 320)" },
  { id: "tense", name: "Tense / Dramatic", bpmRange: [100, 130], color: "oklch(0.50 0.20 0)" },
  { id: "playful", name: "Playful / Fun", bpmRange: [110, 130], color: "oklch(0.70 0.18 150)" },
] as const;

export type MoodId = (typeof MUSIC_MOODS)[number]["id"];

// ----- HELPER FUNCTIONS -----
export function calculateCuts(durationSeconds: number): number {
  // Formula: Cuts = Duration ÷ 2
  return Math.max(1, Math.floor(durationSeconds / 2));
}

export function getDurationPreset(seconds: number) {
  return DURATION_PRESETS.find((p) => p.value === seconds);
}

export function getPlatform(id: PlatformId) {
  return PLATFORMS.find((p) => p.id === id);
}

export function getTemplate(id: TemplateId) {
  return TEMPLATES.find((t) => t.id === id);
}

// ----- CAPTURE GUIDANCE -----
export const CAPTURE_MANTRA = {
  full: "1-2-3 SIAP — 1-2-3 AKSI — 1-2-3 TAHAN",
  parts: [
    {
      phase: "SIAP",
      duration: "2 detik",
      instruction: "Kamera stabil, jangan gerak, lihat subjek",
      do: "Posisikan kamera, stabilkan grip",
      dont: "Mulai gerak dulu",
    },
    {
      phase: "AKSI",
      duration: "2 detik",
      instruction: "Lakukan gerakan kamera / biarkan subjek bergerak",
      do: "Pan, tilt, atau biarkan subjek beraksi",
      dont: "Stop rekam di tengah aksi",
    },
    {
      phase: "TAHAN",
      duration: "2 detik",
      instruction: "Stop gerak, tahan frame akhir 3 hitungan",
      do: "Kunci posisi akhir",
      dont: "Stop rekam sebelum hitungan selesai",
    },
  ],
};

// ----- PRE-CLEAN CHECKS -----
export const PRECLEAN_CHECKS = [
  { id: "black_frames", name: "Detect black frames", severity: "auto_remove" },
  { id: "pre_roll_excess", name: "Trim excess pre-roll", severity: "auto_trim" },
  { id: "post_roll_excess", name: "Trim excess post-roll", severity: "auto_trim" },
  { id: "duplicate_takes", name: "Detect duplicate takes (keep best)", severity: "auto_flag" },
  { id: "shake_detection", name: "Detect camera shake", severity: "auto_stabilize" },
  { id: "blur_detection", name: "Detect motion blur", severity: "flag" },
  { id: "noise_floor", name: "Detect audio noise floor", severity: "flag" },
  { id: "speech_detection", name: "Detect speech segments", severity: "tag" },
] as const;

// ----- EXPORT OPTIONS -----
export const EXPORT_FORMATS = [
  { id: "tiktok_916", label: "TikTok (9:16, 1080×1920)", platform: "tiktok" },
  { id: "reels_916", label: "Reels (9:16, 1080×1920)", platform: "reels" },
  { id: "shorts_916", label: "Shorts (9:16, 1080×1920)", platform: "shorts" },
  { id: "igfeed_11", label: "IG Feed (1:1, 1080×1080)", platform: "igfeed" },
  { id: "youtube_169", label: "YouTube (16:9, 1920×1080)", platform: "youtube" },
] as const;

// ----- SECURITY POLICY -----
export const SECURITY_POLICY = {
  passwordMinLength: 8,
  passwordRequireMixed: true,
  passwordRequireSymbol: true,
  sessionTimeoutMinutes: 30,
  failedLoginLockoutThreshold: 5,
  failedLoginLockoutMinutes: 15,
  rateLimitProjectsPerHour: 10,
  storageQuotaGb: 50,
  exportQuotaPerMonth: 100,
};
