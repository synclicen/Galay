"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Building2, Plus, Trash2 } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";

interface BrandItem {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  color: string | null;
  _count: { overlays: number; musicTracks: number; projects: number };
}

export function AdminBrands() {
  const [brands, setBrands] = useState<BrandItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/brands");
      const data = await res.json();
      if (res.ok) setBrands(data.brands || []);
    } catch {
      toast.error("Gagal memuat brands");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  return (
    <div className="p-6 lg:p-8 max-w-6xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-3xl font-bold galay-gradient-text">Brand Library</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Kelola brand/klien. Setiap brand punya overlay & music library sendiri.
          </p>
        </div>
        <Button onClick={() => setShowCreate(true)} className="galay-gradient-bg text-primary-foreground">
          <Plus className="w-4 h-4" /> Brand Baru
        </Button>
      </div>

      {loading ? (
        <Card className="p-12 text-center text-muted-foreground">Loading...</Card>
      ) : brands.length === 0 ? (
        <Card className="p-12 text-center border-dashed">
          <Building2 className="w-10 h-10 text-muted-foreground mx-auto mb-3" />
          <p className="text-sm text-muted-foreground">Belum ada brand</p>
        </Card>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {brands.map((b) => (
            <Card key={b.id} className="p-5 bg-card/40">
              <div className="flex items-start justify-between mb-3">
                <div
                  className="w-10 h-10 rounded-lg flex items-center justify-center"
                  style={{ background: b.color || "oklch(0.55 0.22 295)" }}
                >
                  <Building2 className="w-5 h-5 text-white" />
                </div>
              </div>
              <h3 className="font-semibold">{b.name}</h3>
              <p className="text-[10px] text-muted-foreground font-mono mt-0.5">
                /{b.slug}
              </p>
              {b.description && (
                <p className="text-xs text-muted-foreground mt-2">{b.description}</p>
              )}
              <div className="mt-4 pt-3 border-t border-border/30 flex gap-4 text-xs">
                <div>
                  <p className="text-muted-foreground">Overlays</p>
                  <p className="font-semibold">{b._count.overlays}</p>
                </div>
                <div>
                  <p className="text-muted-foreground">Music</p>
                  <p className="font-semibold">{b._count.musicTracks}</p>
                </div>
                <div>
                  <p className="text-muted-foreground">Projects</p>
                  <p className="font-semibold">{b._count.projects}</p>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      <CreateBrandDialog open={showCreate} onOpenChange={setShowCreate} onCreated={load} />
    </div>
  );
}

function CreateBrandDialog({
  open,
  onOpenChange,
  onCreated,
}: {
  open: boolean;
  onOpenChange: (b: boolean) => void;
  onCreated: () => void;
}) {
  const [form, setForm] = useState({ name: "", description: "", color: "oklch(0.55 0.22 295)" });
  const [loading, setLoading] = useState(false);

  const handleSubmit = async () => {
    if (!form.name) return;
    setLoading(true);
    try {
      const res = await fetch("/api/brands", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Gagal");
        return;
      }
      toast.success("Brand dibuat!");
      setForm({ name: "", description: "", color: "oklch(0.55 0.22 295)" });
      onOpenChange(false);
      onCreated();
    } catch {
      toast.error("Koneksi gagal");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Brand Baru</DialogTitle>
        </DialogHeader>
        <div className="space-y-3">
          <div>
            <Label className="text-xs">Nama Brand</Label>
            <Input
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="Contoh: Klien A"
            />
          </div>
          <div>
            <Label className="text-xs">Deskripsi (opsional)</Label>
            <Textarea
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              rows={2}
            />
          </div>
          <div>
            <Label className="text-xs">Brand Color (OKLCH)</Label>
            <div className="flex gap-2 items-center">
              <Input
                value={form.color}
                onChange={(e) => setForm({ ...form, color: e.target.value })}
                className="font-mono text-xs"
              />
              <div
                className="w-10 h-10 rounded border border-border"
                style={{ background: form.color }}
              />
            </div>
          </div>
        </div>
        <DialogFooter>
          <Button variant="ghost" onClick={() => onOpenChange(false)}>Batal</Button>
          <Button
            onClick={handleSubmit}
            disabled={loading}
            className="galay-gradient-bg text-primary-foreground"
          >
            {loading ? "..." : "Buat"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
