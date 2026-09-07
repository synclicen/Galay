"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { ScrollText, Filter } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

interface LogItem {
  id: string;
  userId: string | null;
  action: string;
  category: string;
  detail: string | null;
  metadata: string | null;
  createdAt: string;
  user: { id: string; name: string; email: string; role: string } | null;
}

const CATEGORY_COLORS: Record<string, string> = {
  auth: "oklch(0.55 0.22 295)",
  project: "oklch(0.78 0.15 88)",
  admin: "oklch(0.65 0.18 320)",
  export: "oklch(0.60 0.15 250)",
  music: "oklch(0.70 0.18 150)",
  overlay: "oklch(0.50 0.18 0)",
};

export function AdminAudit() {
  const [logs, setLogs] = useState<LogItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [category, setCategory] = useState<string>("all");

  const load = async () => {
    setLoading(true);
    try {
      const url = category === "all" ? "/api/audit" : `/api/audit?category=${category}`;
      const res = await fetch(url);
      const data = await res.json();
      if (res.ok) setLogs(data.logs || []);
    } catch {
      toast.error("Gagal memuat audit log");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [category]);

  return (
    <div className="p-6 lg:p-8 max-w-6xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-3xl font-bold galay-gradient-text">Audit Log</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Semua aksi penting tercatat. Gunakan untuk security audit & troubleshooting.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Filter className="w-4 h-4 text-muted-foreground" />
          <Select value={category} onValueChange={setCategory}>
            <SelectTrigger className="w-40">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All categories</SelectItem>
              <SelectItem value="auth">Auth</SelectItem>
              <SelectItem value="project">Project</SelectItem>
              <SelectItem value="admin">Admin</SelectItem>
              <SelectItem value="export">Export</SelectItem>
              <SelectItem value="music">Music</SelectItem>
              <SelectItem value="overlay">Overlay</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <Card className="bg-card/40 backdrop-blur-sm overflow-hidden">
        {loading ? (
          <div className="text-center py-12 text-muted-foreground">Loading...</div>
        ) : logs.length === 0 ? (
          <div className="text-center py-12">
            <ScrollText className="w-10 h-10 text-muted-foreground/40 mx-auto mb-2" />
            <p className="text-sm text-muted-foreground">Belum ada log</p>
          </div>
        ) : (
          <div className="divide-y divide-border/20">
            {logs.map((log) => (
              <div key={log.id} className="p-4 hover:bg-card/60 transition flex items-start gap-3">
                <div
                  className="w-2 h-2 rounded-full mt-1.5 shrink-0"
                  style={{ background: CATEGORY_COLORS[log.category] || "oklch(0.5 0 0)" }}
                />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <Badge variant="outline" className="text-[10px] py-0">
                      {log.category}
                    </Badge>
                    <span className="text-sm font-medium">{log.action}</span>
                    {log.user && (
                      <span className="text-[10px] text-muted-foreground">
                        by {log.user.name} ({log.user.email})
                      </span>
                    )}
                  </div>
                  {log.detail && (
                    <p className="text-xs text-muted-foreground mt-1">{log.detail}</p>
                  )}
                </div>
                <span className="text-[10px] text-muted-foreground shrink-0">
                  {new Date(log.createdAt).toLocaleString("id-ID", {
                    day: "numeric",
                    month: "short",
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </span>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}
