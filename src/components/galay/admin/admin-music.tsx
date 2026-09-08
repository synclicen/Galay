"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Music as MusicIcon, Plus, Trash2, ShieldCheck } from "lucide-react";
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
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { MUSIC_MOODS, MUSIC_SOURCES } from "@/lib/galay/constants";

interface TrackItem {
  id: string;
  title: string;
  artist: string | null;
  source: string;
  mood: string;
  bpm: number;
  durationSec: number;
  energyCurve: string;
  attribution: string | null;
  licenseType: string;
  commercialUse: boolean;
}

export function AdminMusic() {
  const [tracks, setTracks] = useState<TrackItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/music");
      const data = await res.json();
      if (res.ok) setTracks(data.tracks || []);
    } catch {
      toast.error("Gagal memuat music");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleDelete = async (id: string) => {
    if (!confirm("Hapus track ini?")) return;
    try {
      await fetch(`/api/music?id=${id}`, { method: "DELETE" });
      toast.success("Track dihapus");
      load();
    } catch {
      toast.error("Gagal hapus");
    }
  };

  return (
    <div className="p-6 lg:p-8 max-w-6xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-3xl font-bold galay-gradient-text">Music Library</h1>
          <p className="text-sm text-muted-foreground mt-1">
            100% free music. Zero copyright risk. Semua track free untuk komersial.
          </p>
        </div>
        <Button onClick={() => setShowCreate(true)} className="galay-gradient-bg text-primary-foreground">
          <Plus className="w-4 h-4" /> Tambah Track
        </Button>
      </div>

      {/* License Banner */}
      <Card className="p-4 mb-6 bg-accent/5 border-accent/20">
        <div className="flex items-start gap-3">
          <ShieldCheck className="w-5 h-5 text-accent shrink-0 mt-0.5" />
          <div className="text-xs">
            <p className="font-semibold text-accent-foreground">
              Free Music Sources Only
            </p>
            <p className="text-muted-foreground mt-1">
              Hanya track dari: Pixabay, Mixkit, FMA CC0, YouTube Audio Library,
              dan Platform-Native (TikTok/Reels/Shorts resmi). Tidak ada track berbayar
              atau dengan risiko copyright.
            </p>
          </div>
        </div>
      </Card>

      {loading ? (
        <Card className="p-12 text-center text-muted-foreground">Loading...</Card>
      ) : (
        <div className="space-y-2">
          {tracks.map((t) => {
            const source = MUSIC_SOURCES.find((s) => s.id === t.source);
            const mood = MUSIC_MOODS.find((m) => m.id === t.mood);
            return (
              <Card key={t.id} className="p-4 bg-card/40">
                <div className="flex items-center gap-3">
                  <div
                    className="w-10 h-10 rounded-lg flex items-center justify-center shrink-0"
                    style={{ background: mood?.color || "oklch(0.55 0.22 295)" }}
                  >
                    <MusicIcon className="w-4 h-4 text-white" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-medium truncate">{t.title}</p>
                    <p className="text-xs text-muted-foreground truncate">
                      {t.artist || "Unknown"} • {t.bpm} BPM • {t.durationSec}s •{" "}
                      <span className="capitalize">{t.energyCurve.replace("-", " ")}</span>
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <Badge variant="outline" className="text-[10px]">
                      {source?.name || t.source}
                    </Badge>
                    <Badge
                      variant="outline"
                      className="text-[10px] border-accent/30 text-accent"
                    >
                      {mood?.name || t.mood}
                    </Badge>
                    {t.attribution && (
                      <Badge variant="outline" className="text-[10px]">
                        Attribution
                      </Badge>
                    )}
                    <Button
                      size="icon"
                      variant="ghost"
                      onClick={() => handleDelete(t.id)}
                      className="h-7 w-7"
                    >
                      <Trash2 className="w-3 h-3 text-destructive" />
                    </Button>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      <CreateTrackDialog open={showCreate} onOpenChange={setShowCreate} onCreated={load} />
    </div>
  );
}

function CreateTrackDialog({
  open,
  onOpenChange,
  onCreated,
}: {
  open: boolean;
  onOpenChange: (b: boolean) => void;
  onCreated: () => void;
}) {
  const [form, setForm] = useState({
    title: "",
    artist: "",
    source: "pixabay",
    mood: "energetic",
    bpm: 120,
    durationSec: 180,
    energyCurve: "build-up",
    licenseType: "Pixabay (free commercial)",
    attribution: "",
  });
  const [loading, setLoading] = useState(false);

  const handleSubmit = async () => {
    if (!form.title || !form.bpm || !form.durationSec) {
      toast.error("Title, BPM, dan Duration wajib");
      return;
    }
    setLoading(true);
    try {
      const res = await fetch("/api/music", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          attribution: form.attribution || null,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Gagal");
        return;
      }
      toast.success("Track ditambahkan!");
      onOpenChange(false);
      onCreated();
      setForm({
        title: "",
        artist: "",
        source: "pixabay",
        mood: "energetic",
        bpm: 120,
        durationSec: 180,
        energyCurve: "build-up",
        licenseType: "Pixabay (free commercial)",
        attribution: "",
      });
    } catch {
      toast.error("Koneksi gagal");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Tambah Music Track</DialogTitle>
        </DialogHeader>
        <div className="space-y-3">
          <div>
            <Label className="text-xs">Title</Label>
            <Input
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
            />
          </div>
          <div>
            <Label className="text-xs">Artist (opsional)</Label>
            <Input
              value={form.artist}
              onChange={(e) => setForm({ ...form, artist: e.target.value })}
            />
          </div>
          <div>
            <Label className="text-xs">Source (wajib free)</Label>
            <Select value={form.source} onValueChange={(v) => setForm({ ...form, source: v })}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {MUSIC_SOURCES.map((s) => (
                  <SelectItem key={s.id} value={s.id}>
                    {s.name} ({s.license})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label className="text-xs">Mood</Label>
            <Select value={form.mood} onValueChange={(v) => setForm({ ...form, mood: v })}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {MUSIC_MOODS.map((m) => (
                  <SelectItem key={m.id} value={m.id}>
                    {m.name} ({m.bpmRange[0]}-{m.bpmRange[1]} BPM)
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label className="text-xs">BPM</Label>
              <Input
                type="number"
                value={form.bpm}
                onChange={(e) => setForm({ ...form, bpm: parseInt(e.target.value, 10) })}
              />
            </div>
            <div>
              <Label className="text-xs">Duration (sec)</Label>
              <Input
                type="number"
                value={form.durationSec}
                onChange={(e) =>
                  setForm({ ...form, durationSec: parseInt(e.target.value, 10) })
                }
              />
            </div>
          </div>
          <div>
            <Label className="text-xs">Energy Curve</Label>
            <Select
              value={form.energyCurve}
              onValueChange={(v) => setForm({ ...form, energyCurve: v })}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <option value="build-up">Build-up</option>
                <option value="drop-driven">Drop-driven</option>
                <option value="steady">Steady</option>
                <option value="wave">Wave</option>
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label className="text-xs">License Type</Label>
            <Input
              value={form.licenseType}
              onChange={(e) => setForm({ ...form, licenseType: e.target.value })}
            />
          </div>
          <div>
            <Label className="text-xs">Attribution (opsional, jika wajib)</Label>
            <Input
              value={form.attribution}
              onChange={(e) => setForm({ ...form, attribution: e.target.value })}
              placeholder="Music by X from Y"
            />
          </div>
        </div>
        <DialogFooter>
          <Button variant="ghost" onClick={() => onOpenChange(false)}>Batal</Button>
          <Button
            onClick={handleSubmit}
            disabled={loading}
            className="galay-gradient-bg text-primary-foreground"
          >
            {loading ? "..." : "Tambah"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
