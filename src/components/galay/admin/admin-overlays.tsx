"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Image as ImageIcon, Upload, Check } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { PLATFORMS } from "@/lib/galay/constants";

interface BrandItem {
  id: string;
  name: string;
}

interface OverlayItem {
  id: string;
  brandId: string;
  platform: string;
  name: string;
  fileUrl: string | null;
  width: number | null;
  height: number | null;
  brand: { id: string; name: string };
}

export function AdminOverlays() {
  const [brands, setBrands] = useState<BrandItem[]>([]);
  const [overlays, setOverlays] = useState<OverlayItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedBrand, setSelectedBrand] = useState<string>("");
  const [form, setForm] = useState({
    platform: "tiktok",
    name: "",
    fileUrl: "",
    width: 1080,
    height: 1920,
  });
  const [saving, setSaving] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const [bRes, oRes] = await Promise.all([
        fetch("/api/brands"),
        fetch("/api/overlays"),
      ]);
      const bData = await bRes.json();
      const oData = await oRes.json();
      if (bRes.ok) {
        setBrands(bData.brands || []);
        if (!selectedBrand && bData.brands?.length > 0) {
          setSelectedBrand(bData.brands[0].id);
        }
      }
      if (oRes.ok) setOverlays(oData.overlays || []);
    } catch {
      toast.error("Gagal memuat");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleSave = async () => {
    if (!selectedBrand || !form.name) {
      toast.error("Pilih brand dan isi nama overlay");
      return;
    }
    if (!form.fileUrl) {
      toast.error("File URL wajib diisi");
      return;
    }
    setSaving(true);
    try {
      const res = await fetch("/api/overlays", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          brandId: selectedBrand,
          width: parseInt(String(form.width), 10),
          height: parseInt(String(form.height), 10),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Gagal simpan");
        return;
      }
      toast.success(`Overlay "${form.name}" disimpan untuk ${form.platform}!`);
      setForm({
        platform: "tiktok",
        name: "",
        fileUrl: "",
        width: 1080,
        height: 1920,
      });
      // Wait for load to complete before re-enabling save
      await load();
    } catch {
      toast.error("Koneksi gagal");
    } finally {
      setSaving(false);
    }
  };

  // Group overlays by brand+platform
  const brandOverlays = overlays.filter((o) => o.brandId === selectedBrand);

  return (
    <div className="p-6 lg:p-8 max-w-6xl mx-auto">
      <div className="mb-6">
        <h1 className="text-3xl font-bold galay-gradient-text">Overlay Library</h1>
        <p className="text-sm text-muted-foreground mt-1">
          Kelola PNG overlay per brand per platform. PNG harus transparan, sesuai resolusi platform.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Upload Form */}
        <Card className="p-5 bg-card/40 space-y-4">
          <h2 className="font-semibold flex items-center gap-2">
            <Upload className="w-4 h-4" /> Upload Overlay
          </h2>

          <div>
            <Label className="text-xs">Brand</Label>
            <Select value={selectedBrand} onValueChange={setSelectedBrand}>
              <SelectTrigger>
                <SelectValue placeholder="Pilih brand..." />
              </SelectTrigger>
              <SelectContent>
                {brands.map((b) => (
                  <SelectItem key={b.id} value={b.id}>
                    {b.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div>
            <Label className="text-xs">Platform</Label>
            <Select
              value={form.platform}
              onValueChange={(v) => {
                const p = PLATFORMS.find((pl) => pl.id === v);
                if (p) {
                  const [w, h] = p.resolution.split("×").map((n) => parseInt(n, 10));
                  setForm({ ...form, platform: v, width: w, height: h });
                }
              }}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {PLATFORMS.map((p) => (
                  <SelectItem key={p.id} value={p.id}>
                    {p.icon} {p.name} ({p.resolution})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div>
            <Label className="text-xs">Overlay Name</Label>
            <Input
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder={`${selectedBrand}_tiktok_v1.png`}
            />
          </div>

          <div>
            <Label className="text-xs">File URL (PNG)</Label>
            <Input
              value={form.fileUrl}
              onChange={(e) => setForm({ ...form, fileUrl: e.target.value })}
              placeholder="/overlays/brand_tiktok.png"
              className="font-mono text-xs"
            />
            <p className="text-[10px] text-muted-foreground mt-1">
              Production: drag &amp; drop file PNG. MVP: isi URL path ke file.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label className="text-xs">Width</Label>
              <Input
                type="number"
                value={form.width}
                onChange={(e) =>
                  setForm({ ...form, width: parseInt(e.target.value, 10) })
                }
              />
            </div>
            <div>
              <Label className="text-xs">Height</Label>
              <Input
                type="number"
                value={form.height}
                onChange={(e) =>
                  setForm({ ...form, height: parseInt(e.target.value, 10) })
                }
              />
            </div>
          </div>

          <Button
            onClick={handleSave}
            disabled={saving}
            className="w-full galay-gradient-bg text-primary-foreground"
          >
            {saving ? "Menyimpan..." : "Simpan Overlay"}
          </Button>
        </Card>

        {/* Existing Overlays */}
        <Card className="p-5 bg-card/40">
          <h2 className="font-semibold mb-4 flex items-center gap-2">
            <ImageIcon className="w-4 h-4" /> Existing Overlays
          </h2>
          {loading ? (
            <p className="text-sm text-muted-foreground text-center py-8">Loading...</p>
          ) : brandOverlays.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-8">
              Belum ada overlay untuk brand ini
            </p>
          ) : (
            <div className="space-y-2">
              {brandOverlays.map((o) => {
                const plat = PLATFORMS.find((p) => p.id === o.platform);
                return (
                  <div
                    key={o.id}
                    className="p-3 rounded-lg bg-background/40 border border-border/30 flex items-center gap-3"
                  >
                    <div
                      className="w-12 h-12 rounded border border-border/50 flex items-center justify-center shrink-0"
                      style={{ background: "linear-gradient(135deg, oklch(0.30 0.04 290), oklch(0.20 0.04 290))" }}
                    >
                      <span className="text-lg">{plat?.icon}</span>
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium truncate">{o.name}</p>
                      <p className="text-[10px] text-muted-foreground">
                        {plat?.name} • {o.width}×{o.height}
                      </p>
                    </div>
                    <Badge variant="outline" className="text-[10px]">
                      <Check className="w-2.5 h-2.5 mr-1" /> Active
                    </Badge>
                  </div>
                );
              })}
            </div>
          )}
        </Card>
      </div>

      {/* Spec Table */}
      <Card className="p-5 mt-6 bg-card/40">
        <h2 className="font-semibold mb-3">PNG Spec per Platform</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="text-muted-foreground border-b border-border/30">
                <th className="text-left py-2">Platform</th>
                <th className="text-left py-2">Resolution</th>
                <th className="text-left py-2">Aspect</th>
                <th className="text-left py-2">Safe Zone (top/bottom)</th>
              </tr>
            </thead>
            <tbody>
              {PLATFORMS.map((p) => (
                <tr key={p.id} className="border-b border-border/20">
                  <td className="py-2">{p.icon} {p.name}</td>
                  <td className="py-2 font-mono">{p.resolution}</td>
                  <td className="py-2">{p.aspect}</td>
                  <td className="py-2">{p.safeZone.top}px / {p.safeZone.bottom}px</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
