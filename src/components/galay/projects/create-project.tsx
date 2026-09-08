"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { ArrowLeft, ArrowRight, Sparkles, Zap } from "lucide-react";
import { useUIStore } from "@/stores/ui";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Progress } from "@/components/ui/progress";
import {
  DURATION_PRESETS,
  PLATFORMS,
  TEMPLATES,
  UPLOAD_MODES,
  calculateCuts,
  type PlatformId,
  type TemplateId,
  type UploadMode,
} from "@/lib/galay/constants";
import { cn } from "@/lib/utils";

interface Brand {
  id: string;
  name: string;
  color: string | null;
}

export function CreateProject() {
  const { setView, openProject } = useUIStore();
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [brands, setBrands] = useState<Brand[]>([]);

  const [form, setForm] = useState({
    name: "",
    description: "",
    brandId: "",
    durationSec: 30,
    platform: "tiktok" as PlatformId,
    template: "highlight" as TemplateId,
    uploadMode: "segmented" as UploadMode,
  });

  // Load brands on mount
  useState(() => {
    fetch("/api/brands")
      .then((r) => r.json())
      .then((d) => setBrands(d.brands || []))
      .catch(() => toast.error("Gagal memuat brands"));
  });

  const updateForm = (k: string, v: unknown) =>
    setForm((prev) => ({ ...prev, [k]: v }));

  const handleCreate = async () => {
    if (!form.name || !form.brandId) {
      toast.error("Nama project dan brand wajib diisi");
      return;
    }
    setLoading(true);
    try {
      const res = await fetch("/api/projects", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Gagal membuat project");
        return;
      }
      toast.success("Project dibuat! Lanjut upload clips.");
      openProject(data.project.id);
    } catch {
      toast.error("Koneksi gagal");
    } finally {
      setLoading(false);
    }
  };

  const cuts = calculateCuts(form.durationSec);
  const platform = PLATFORMS.find((p) => p.id === form.platform);
  const template = TEMPLATES.find((t) => t.id === form.template);

  return (
    <div className="p-6 lg:p-8 max-w-4xl mx-auto">
      <div className="mb-6">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => setView("dashboard")}
          className="mb-4"
        >
          <ArrowLeft className="w-4 h-4" /> Kembali
        </Button>
        <h1 className="text-3xl font-bold galay-gradient-text">Project Baru</h1>
        <p className="text-sm text-muted-foreground mt-2">
          Stage 1 dari 7 — Tentukan parameter project. Sistem akan menghitung jumlah cut otomatis.
        </p>
      </div>

      <Card className="p-6 lg:p-8 space-y-6">
        {/* Step 1: Identity */}
        <div className="space-y-3">
          <Label className="text-xs uppercase tracking-wider text-muted-foreground">
            Nama Project
          </Label>
          <Input
            value={form.name}
            onChange={(e) => updateForm("name", e.target.value)}
            placeholder="Contoh: Product Launch September 2026"
            className="bg-background/60"
          />
        </div>

        <div className="space-y-3">
          <Label className="text-xs uppercase tracking-wider text-muted-foreground">
            Deskripsi (opsional)
          </Label>
          <Textarea
            value={form.description}
            onChange={(e) => updateForm("description", e.target.value)}
            placeholder="Catatan untuk project ini..."
            rows={2}
            className="bg-background/60"
          />
        </div>

        <div className="space-y-3">
          <Label className="text-xs uppercase tracking-wider text-muted-foreground">
            Brand / Klien
          </Label>
          <Select
            value={form.brandId}
            onValueChange={(v) => updateForm("brandId", v)}
          >
            <SelectTrigger className="bg-background/60">
              <SelectValue placeholder="Pilih brand..." />
            </SelectTrigger>
            <SelectContent>
              {brands.map((b) => (
                <SelectItem key={b.id} value={b.id}>
                  <span className="flex items-center gap-2">
                    <span
                      className="w-2 h-2 rounded-full"
                      style={{ background: b.color || "oklch(0.55 0.22 295)" }}
                    />
                    {b.name}
                  </span>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* Step 2: Duration & Platform */}
        <div className="space-y-3">
          <Label className="text-xs uppercase tracking-wider text-muted-foreground">
            Durasi Video Final
          </Label>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2">
            {DURATION_PRESETS.map((preset) => (
              <button
                key={preset.value}
                onClick={() => updateForm("durationSec", preset.value)}
                className={cn(
                  "p-3 rounded-lg border text-left transition",
                  form.durationSec === preset.value
                    ? "border-primary bg-primary/10 galay-card-glow"
                    : "border-border hover:border-primary/40 bg-background/60"
                )}
              >
                <p className="text-sm font-semibold">{preset.label}</p>
                <p className="text-[10px] text-muted-foreground mt-0.5">
                  {preset.cuts} cut
                </p>
                <p className="text-[10px] text-muted-foreground/70 mt-0.5">
                  {preset.note}
                </p>
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-3">
          <Label className="text-xs uppercase tracking-wider text-muted-foreground">
            Platform Tujuan
          </Label>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2">
            {PLATFORMS.map((p) => (
              <button
                key={p.id}
                onClick={() => updateForm("platform", p.id)}
                className={cn(
                  "p-3 rounded-lg border text-center transition",
                  form.platform === p.id
                    ? "border-primary bg-primary/10 galay-card-glow"
                    : "border-border hover:border-primary/40 bg-background/60"
                )}
              >
                <div className="text-2xl mb-1">{p.icon}</div>
                <p className="text-xs font-medium">{p.name}</p>
                <p className="text-[10px] text-muted-foreground mt-1">
                  {p.aspect} • {p.pacingLabel}
                </p>
              </button>
            ))}
          </div>
        </div>

        {/* Step 3: Template & Upload Mode */}
        <div className="space-y-3">
          <Label className="text-xs uppercase tracking-wider text-muted-foreground">
            Template Shoot
          </Label>
          <RadioGroup
            value={form.template}
            onValueChange={(v) => updateForm("template", v)}
            className="grid grid-cols-1 sm:grid-cols-2 gap-3"
          >
            {TEMPLATES.map((t) => (
              <button
                key={t.id}
                onClick={() => updateForm("template", t.id)}
                className={cn(
                  "p-4 rounded-lg border text-left transition",
                  form.template === t.id
                    ? "border-primary bg-primary/10 galay-card-glow"
                    : "border-border hover:border-primary/40 bg-background/60"
                )}
              >
                <div className="flex items-start justify-between mb-2">
                  <div className="flex items-center gap-2">
                    <RadioGroupItem value={t.id} id={`tpl-${t.id}`} />
                    <Label htmlFor={`tpl-${t.id}`} className="font-semibold cursor-pointer">
                      {t.name}
                    </Label>
                  </div>
                  <span className="text-[10px] px-2 py-0.5 rounded bg-accent/20 text-accent-foreground">
                    {t.captureDuration}s/cut
                  </span>
                </div>
                <p className="text-xs text-muted-foreground">{t.description}</p>
                <p className="text-[10px] text-muted-foreground/70 mt-2 italic">
                  Mantra: {t.mantra}
                </p>
              </button>
            ))}
          </RadioGroup>
        </div>

        <div className="space-y-3">
          <Label className="text-xs uppercase tracking-wider text-muted-foreground">
            Upload Mode
          </Label>
          <RadioGroup
            value={form.uploadMode}
            onValueChange={(v) => updateForm("uploadMode", v)}
            className="grid grid-cols-1 sm:grid-cols-2 gap-3"
          >
            {UPLOAD_MODES.map((m) => (
              <button
                key={m.id}
                onClick={() => updateForm("uploadMode", m.id)}
                className={cn(
                  "p-4 rounded-lg border text-left transition",
                  form.uploadMode === m.id
                    ? "border-primary bg-primary/10 galay-card-glow"
                    : "border-border hover:border-primary/40 bg-background/60"
                )}
              >
                <div className="flex items-start justify-between mb-1">
                  <div className="flex items-center gap-2">
                    <RadioGroupItem value={m.id} id={`mode-${m.id}`} />
                    <Label htmlFor={`mode-${m.id}`} className="font-semibold cursor-pointer">
                      {m.name}
                    </Label>
                  </div>
                  {m.recommended && (
                    <span className="text-[10px] px-2 py-0.5 rounded bg-accent/20 text-accent-foreground">
                      Recommended
                    </span>
                  )}
                </div>
                <p className="text-xs text-muted-foreground">{m.description}</p>
              </button>
            ))}
          </RadioGroup>
        </div>

        {/* Summary */}
        <div className="p-4 rounded-lg bg-card/40 border border-border/30 space-y-2">
          <div className="flex items-center gap-2 mb-2">
            <Sparkles className="w-4 h-4 text-accent" />
            <p className="text-xs uppercase tracking-wider font-semibold">Ringkasan</p>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
            <div>
              <p className="text-muted-foreground">Durasi final</p>
              <p className="font-semibold">{form.durationSec} detik</p>
            </div>
            <div>
              <p className="text-muted-foreground">Jumlah cut wajib</p>
              <p className="font-semibold text-accent">{cuts} cut</p>
            </div>
            <div>
              <p className="text-muted-foreground">Pacing per cut</p>
              <p className="font-semibold">{platform?.pacingLabel}</p>
            </div>
            <div>
              <p className="text-muted-foreground">Capture per cut</p>
              <p className="font-semibold">{template?.captureDuration}s</p>
            </div>
          </div>
          <div className="pt-2 border-t border-border/30 text-xs text-muted-foreground">
            <p>
              <strong className="text-foreground">Formula:</strong> Cuts = Duration ÷ 2
              → {form.durationSec} ÷ 2 = {cuts} cut
            </p>
            <p className="mt-1">
              <strong className="text-foreground">Total footage dibutuhkan:</strong>{" "}
              ~{cuts * (template?.captureDuration || 5)} detik raw
            </p>
          </div>
        </div>

        <div className="flex justify-end gap-3 pt-4 border-t border-border/30">
          <Button variant="ghost" onClick={() => setView("dashboard")}>
            Batal
          </Button>
          <Button
            onClick={handleCreate}
            disabled={loading || !form.name || !form.brandId}
            className="galay-gradient-bg text-primary-foreground"
          >
            {loading ? (
              <div className="w-4 h-4 border-2 border-primary-foreground/30 border-t-primary-foreground rounded-full animate-spin" />
            ) : (
              <Zap className="w-4 h-4" />
            )}
            Buat & Lanjut Upload
          </Button>
        </div>
      </Card>
    </div>
  );
}
