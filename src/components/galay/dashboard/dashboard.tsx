"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import {
  FolderOpen,
  Clock,
  CheckCircle2,
  Zap,
  Plus,
  TrendingUp,
  Film,
  Sparkles,
} from "lucide-react";
import { useSessionStore } from "@/stores/session";
import { useUIStore } from "@/stores/ui";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { PROJECT_STAGES, getPlatform } from "@/lib/galay/constants";
import { cn } from "@/lib/utils";

interface ProjectItem {
  id: string;
  name: string;
  status: string;
  durationSec: number;
  cutCount: number;
  platform: string;
  template: string;
  brand: { id: string; name: string; color: string | null };
  musicTrack: { id: string; title: string; bpm: number } | null;
  _count: { clips: number };
  createdAt: string;
  updatedAt: string;
}

const STATUS_LABELS: Record<string, string> = {
  stage_1_create: "Stage 1 — Create",
  stage_2_upload: "Stage 2 — Upload",
  stage_3_preclean: "Stage 3 — Pre-Clean",
  stage_4_review: "Stage 4 — Review",
  stage_5_music: "Stage 5 — Music",
  stage_6_autoedit: "Stage 6 — Auto-Edit",
  stage_7_export: "Stage 7 — Export",
  completed: "✓ Completed",
  archived: "Archived",
};

export function Dashboard() {
  const { user } = useSessionStore();
  const { setView, openProject } = useUIStore();
  const [projects, setProjects] = useState<ProjectItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadProjects();
  }, []);

  const loadProjects = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/projects");
      const data = await res.json();
      if (res.ok) setProjects(data.projects || []);
    } catch {
      toast.error("Gagal memuat projects");
    } finally {
      setLoading(false);
    }
  };

  const stats = {
    total: projects.length,
    inProgress: projects.filter(
      (p) => !p.status.startsWith("completed") && !p.status.startsWith("archived")
    ).length,
    completed: projects.filter((p) => p.status === "completed").length,
    totalClips: projects.reduce((sum, p) => sum + p._count.clips, 0),
  };

  return (
    <div className="p-6 lg:p-8 max-w-7xl mx-auto">
      {/* Header */}
      <div className="mb-8 flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-[0.3em] text-muted-foreground mb-2">
            Welcome back
          </p>
          <h1 className="text-3xl lg:text-4xl font-bold">
            <span className="galay-gradient-text">{user?.name}</span>
          </h1>
          <p className="text-sm text-muted-foreground mt-2">
            Kelola project auto-edit video Anda dari raw footage sampai branded export.
          </p>
        </div>
        {user?.role !== "viewer" && (
          <Button
            onClick={() => setView("project_new")}
            className="galay-gradient-bg text-primary-foreground hover:opacity-90 shadow-lg shadow-primary/20"
          >
            <Plus className="w-4 h-4" />
            Project Baru
          </Button>
        )}
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <StatCard
          icon={<FolderOpen className="w-5 h-5" />}
          label="Total Projects"
          value={stats.total}
          color="oklch(0.55 0.22 295)"
        />
        <StatCard
          icon={<Clock className="w-5 h-5" />}
          label="In Progress"
          value={stats.inProgress}
          color="oklch(0.78 0.15 88)"
        />
        <StatCard
          icon={<CheckCircle2 className="w-5 h-5" />}
          label="Completed"
          value={stats.completed}
          color="oklch(0.75 0.02 280)"
        />
        <StatCard
          icon={<Film className="w-5 h-5" />}
          label="Total Clips"
          value={stats.totalClips}
          color="oklch(0.65 0.18 320)"
        />
      </div>

      {/* Project List */}
      <div className="mb-6 flex items-center justify-between">
        <h2 className="text-xl font-semibold">Recent Projects</h2>
        <Button variant="ghost" size="sm" onClick={loadProjects}>
          Refresh
        </Button>
      </div>

      {loading ? (
        <div className="grid gap-3">
          {[1, 2, 3].map((i) => (
            <Card key={i} className="p-5 animate-pulse">
              <div className="h-5 bg-muted rounded w-1/3 mb-3" />
              <div className="h-3 bg-muted rounded w-1/2 mb-2" />
              <div className="h-3 bg-muted rounded w-1/4" />
            </Card>
          ))}
        </div>
      ) : projects.length === 0 ? (
        <Card className="p-12 text-center border-dashed">
          <div className="inline-flex p-4 rounded-2xl galay-gradient-bg mb-4">
            <Sparkles className="w-8 h-8 text-primary-foreground" />
          </div>
          <h3 className="text-lg font-semibold mb-2">Belum ada project</h3>
          <p className="text-sm text-muted-foreground mb-6 max-w-md mx-auto">
            Mulai project pertama Anda. Upload raw footage dari videographer,
            sistem akan otomatis pre-clean, pilih best cuts, dan render multi-platform.
          </p>
          {user?.role !== "viewer" && (
            <Button
              onClick={() => setView("project_new")}
              className="galay-gradient-bg text-primary-foreground"
            >
              <Plus className="w-4 h-4" />
              Buat Project Pertama
            </Button>
          )}
        </Card>
      ) : (
        <div className="grid gap-3">
          {projects.map((project) => (
            <ProjectRow
              key={project.id}
              project={project}
              onClick={() => openProject(project.id)}
            />
          ))}
        </div>
      )}

      {/* Workflow helper */}
      {projects.length > 0 && (
        <Card className="mt-8 p-6 bg-card/40 backdrop-blur-sm">
          <div className="flex items-center gap-2 mb-3">
            <Zap className="w-4 h-4 text-accent" />
            <h3 className="text-sm font-semibold">Workflow 7-Stage Galay</h3>
          </div>
          <div className="flex flex-wrap gap-2">
            {PROJECT_STAGES.map((stage, i) => (
              <div key={stage.id} className="flex items-center gap-2">
                <Badge
                  variant="outline"
                  className="border-primary/30 text-foreground px-3 py-1"
                >
                  <span className="text-[10px] text-muted-foreground mr-1">
                    {stage.id}.
                  </span>
                  {stage.short}
                </Badge>
                {i < PROJECT_STAGES.length - 1 && (
                  <span className="text-muted-foreground text-xs">→</span>
                )}
              </div>
            ))}
          </div>
        </Card>
      )}
    </div>
  );
}

function StatCard({
  icon,
  label,
  value,
  color,
}: {
  icon: React.ReactNode;
  label: string;
  value: number;
  color: string;
}) {
  return (
    <Card className="p-5 galay-card-glow bg-card/60 backdrop-blur-sm">
      <div className="flex items-start justify-between mb-3">
        <div
          className="p-2 rounded-lg"
          style={{ background: `color-mix(in oklch, ${color} 25%, transparent)`, color }}
        >
          {icon}
        </div>
        <TrendingUp className="w-4 h-4 text-muted-foreground/40" />
      </div>
      <p className="text-3xl font-bold">{value}</p>
      <p className="text-xs text-muted-foreground mt-1 uppercase tracking-wider">
        {label}
      </p>
    </Card>
  );
}

function ProjectRow({
  project,
  onClick,
}: {
  project: ProjectItem;
  onClick: () => void;
}) {
  const platform = getPlatform(project.platform as never);
  const stageIdx = parseInt(
    project.status.replace("stage_", "").replace("_", "").replace("create", "1")
      .replace("upload", "2").replace("preclean", "3").replace("review", "4")
      .replace("music", "5").replace("autoedit", "6").replace("export", "7"),
    10
  );
  const isCompleted = project.status === "completed";
  const progress = isCompleted ? 100 : Math.min(100, (stageIdx / 7) * 100);

  return (
    <Card
      onClick={onClick}
      className="p-5 cursor-pointer hover:border-primary/40 hover:bg-card/80 transition group"
    >
      <div className="flex items-start justify-between gap-4">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1">
            <h3 className="font-semibold truncate group-hover:text-primary transition">
              {project.name}
            </h3>
            {isCompleted && (
              <CheckCircle2 className="w-4 h-4 text-accent shrink-0" />
            )}
          </div>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
            <span className="flex items-center gap-1">
              <span
                className="w-2 h-2 rounded-full"
                style={{ background: project.brand.color || "oklch(0.55 0.22 295)" }}
              />
              {project.brand.name}
            </span>
            <span>•</span>
            <span className="capitalize">{platform?.icon} {platform?.name}</span>
            <span>•</span>
            <span>{project.durationSec}s • {project.cutCount} cut</span>
            <span>•</span>
            <span className="capitalize">{project.template}</span>
          </div>
          <div className="mt-3 flex items-center gap-3">
            <Progress value={progress} className="h-1.5 flex-1" />
            <span className="text-[10px] uppercase tracking-wider text-muted-foreground shrink-0">
              {STATUS_LABELS[project.status] || project.status}
            </span>
          </div>
        </div>
      </div>
    </Card>
  );
}
