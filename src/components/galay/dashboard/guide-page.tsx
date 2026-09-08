"use client";

import { Card } from "@/components/ui/card";
import { CAPTURE_MANTRA, TEMPLATES } from "@/lib/galay/constants";
import { Camera, Film, Clapperboard, CheckCircle2, X } from "lucide-react";

export function GuidePage() {
  return (
    <div className="p-6 lg:p-8 max-w-5xl mx-auto">
      <div className="mb-8">
        <h1 className="text-3xl font-bold galay-gradient-text">Panduan 1-2-3</h1>
        <p className="text-sm text-muted-foreground mt-2">
          Mantra capture untuk videographer: <strong>SIAP — AKSI — TAHAN</strong>.
          Setiap clip 5-6 detik dengan struktur 3 zona waktu.
        </p>
      </div>

      {/* Mantra Hero */}
      <Card className="p-8 mb-8 galay-gradient-bg text-primary-foreground text-center">
        <p className="text-xs uppercase tracking-[0.4em] opacity-70 mb-3">
          Mantra Capture
        </p>
        <p className="text-3xl lg:text-4xl font-bold tracking-tight">
          {CAPTURE_MANTRA.full}
        </p>
        <p className="text-xs opacity-70 mt-4">
          Total 6 detik per cut • 15 cut per 30 detik video • Rasio 3:1 footage
        </p>
      </Card>

      {/* Three Phases */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 mb-8">
        {CAPTURE_MANTRA.parts.map((phase, i) => {
          const Icon = [Camera, Clapperboard, Film][i];
          return (
            <Card key={phase.phase} className="p-6 bg-card/40">
              <div className="flex items-center justify-between mb-4">
                <div className="p-3 rounded-xl galay-gradient-bg">
                  <Icon className="w-6 h-6 text-primary-foreground" />
                </div>
                <span className="text-3xl font-bold text-muted-foreground/30">
                  {i + 1}
                </span>
              </div>
              <h3 className="text-xl font-bold mb-1">{phase.phase}</h3>
              <p className="text-xs text-accent mb-3">{phase.duration}</p>
              <p className="text-sm mb-4">{phase.instruction}</p>
              <div className="space-y-2 text-xs">
                <div className="flex items-start gap-2 text-green-500">
                  <CheckCircle2 className="w-3 h-3 mt-0.5 shrink-0" />
                  <span>{phase.do}</span>
                </div>
                <div className="flex items-start gap-2 text-destructive">
                  <X className="w-3 h-3 mt-0.5 shrink-0" />
                  <span>{phase.dont}</span>
                </div>
              </div>
            </Card>
          );
        })}
      </div>

      {/* Templates */}
      <div className="mb-8">
        <h2 className="text-xl font-semibold mb-4">Template Shoot</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {TEMPLATES.map((t) => (
            <Card key={t.id} className="p-5 bg-card/40">
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-lg font-semibold">{t.name}</h3>
                <span className="text-xs px-2 py-1 rounded bg-accent/20 text-accent-foreground">
                  {t.captureDuration}s/cut
                </span>
              </div>
              <p className="text-sm text-muted-foreground mb-3">{t.description}</p>
              <div className="space-y-2 text-xs">
                <div>
                  <span className="text-muted-foreground">Range aman:</span>{" "}
                  <span>{t.captureRange[0]}-{t.captureRange[1]} detik per cut</span>
                </div>
                <div>
                  <span className="text-muted-foreground">Beat sheet:</span>{" "}
                  <span>{t.beatSheet.join(" → ")}</span>
                </div>
                <div>
                  <span className="text-muted-foreground">Energy curve:</span>{" "}
                  <span className="capitalize">{t.energyCurve.replace("-", " ")}</span>
                </div>
              </div>
            </Card>
          ))}
        </div>
      </div>

      {/* Checklist */}
      <Card className="p-6 bg-card/40">
        <h2 className="text-lg font-semibold mb-4">Checklist Cepat</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-2 text-sm">
          {[
            "Tahu template hari ini: Highlight (5s) atau Story (6s)?",
            "Stabilkan kamera / pegang gimbal dengan benar",
            "Tekan record → hitung 1-2-3 (SIAP, jangan gerak)",
            "Mulai aksi → hitung 1-2-3 (AKSI)",
            "Tahan setelah aksi → hitung 1-2-3 (TAHAN)",
            "Stop rekam setelah 9 hitungan (~6 detik total)",
            "Subject tetap di tengah frame (safe zone)",
            "Jangan zoom terlalu tight — sisakan 20% ruang",
            "Rekam audio ambient (jangan mute)",
            "Variasikan: wide → medium → close-up",
          ].map((item) => (
            <div key={item} className="flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 text-accent mt-0.5 shrink-0" />
              <span className="text-xs">{item}</span>
            </div>
          ))}
        </div>
        <div className="mt-6 p-4 rounded-lg bg-destructive/10 border border-destructive/20">
          <p className="text-xs font-semibold text-destructive mb-2">JANGAN LAKUKAN:</p>
          <ul className="space-y-1 text-xs text-destructive/80">
            <li>❌ Rekam 1-2 detik lalu stop (terlalu pendek)</li>
            <li>❌ Stop rekam tepat saat aksi selesai (tidak ada post-roll)</li>
            <li>❌ Rekam 15-20 detik untuk 1 cut (mubazir storage)</li>
            <li>❌ Gerakkan kamera sebelum tekan record (pre-roll hilang)</li>
          </ul>
        </div>
      </Card>
    </div>
  );
}
