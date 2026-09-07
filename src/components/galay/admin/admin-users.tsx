"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import {
  Users as UsersIcon,
  Plus,
  Trash2,
  ShieldCheck,
  Mail,
  KeyRound,
  Copy,
  X,
} from "lucide-react";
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
import { ROLES } from "@/lib/galay/constants";
import { cn } from "@/lib/utils";

interface UserItem {
  id: string;
  email: string;
  username: string;
  name: string;
  role: string;
  status: string;
  phone: string | null;
  createdAt: string;
  lastLoginAt: string | null;
  _count: { projects: number };
}

interface BrandItem {
  id: string;
  name: string;
}

export function AdminUsers() {
  const [users, setUsers] = useState<UserItem[]>([]);
  const [brands, setBrands] = useState<BrandItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [createdCreds, setCreatedCreds] = useState<{
    email: string;
    password: string;
  } | null>(null);

  const load = async () => {
    setLoading(true);
    try {
      const [uRes, bRes] = await Promise.all([
        fetch("/api/users"),
        fetch("/api/brands"),
      ]);
      const uData = await uRes.json();
      const bData = await bRes.json();
      if (uRes.ok) setUsers(uData.users || []);
      if (bRes.ok) setBrands(bData.brands || []);
    } catch {
      toast.error("Gagal memuat data");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleSuspend = async (id: string, currentStatus: string) => {
    const newStatus = currentStatus === "active" ? "suspended" : "active";
    // For MVP, we don't have a dedicated update endpoint — just show toast
    toast.info(`Fitur suspend memerlukan endpoint update user (MVP: ${newStatus})`);
  };

  return (
    <div className="p-6 lg:p-8 max-w-6xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-3xl font-bold galay-gradient-text">User Management</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Invitation-only. Hanya Super Admin yang bisa membuat akun editor/viewer baru.
          </p>
        </div>
        <Button onClick={() => setShowCreate(true)} className="galay-gradient-bg text-primary-foreground">
          <Plus className="w-4 h-4" /> Buat Akun
        </Button>
      </div>

      <Card className="bg-card/40 backdrop-blur-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border/30 text-xs uppercase tracking-wider text-muted-foreground">
                <th className="text-left p-4">User</th>
                <th className="text-left p-4">Role</th>
                <th className="text-left p-4">Status</th>
                <th className="text-left p-4">Projects</th>
                <th className="text-left p-4">Last Login</th>
                <th className="text-right p-4">Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={6} className="text-center py-12 text-muted-foreground">
                    Loading...
                  </td>
                </tr>
              ) : users.length === 0 ? (
                <tr>
                  <td colSpan={6} className="text-center py-12 text-muted-foreground">
                    Belum ada user
                  </td>
                </tr>
              ) : (
                users.map((u) => {
                  const role = ROLES.find((r) => r.id === u.role);
                  return (
                    <tr
                      key={u.id}
                      className="border-b border-border/20 hover:bg-card/60 transition"
                    >
                      <td className="p-4">
                        <div className="flex items-center gap-3">
                          <div className="w-9 h-9 rounded-full galay-gradient-bg flex items-center justify-center text-xs font-bold text-primary-foreground shrink-0">
                            {u.name.charAt(0).toUpperCase()}
                          </div>
                          <div className="min-w-0">
                            <p className="font-medium truncate">{u.name}</p>
                            <p className="text-[11px] text-muted-foreground truncate">
                              {u.email}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="p-4">
                        <Badge
                          variant="outline"
                          className={cn("border-border/50")}
                          style={{
                            color: role?.color,
                            borderColor: `color-mix(in oklch, ${role?.color} 30%, transparent)`,
                          }}
                        >
                          {role?.badge} {role?.name}
                        </Badge>
                      </td>
                      <td className="p-4">
                        <span
                          className={cn(
                            "inline-flex items-center gap-1 text-xs",
                            u.status === "active" ? "text-green-500" : "text-destructive"
                          )}
                        >
                          <span
                            className={cn(
                              "w-1.5 h-1.5 rounded-full",
                              u.status === "active" ? "bg-green-500" : "bg-destructive"
                            )}
                          />
                          <span className="capitalize">{u.status}</span>
                        </span>
                      </td>
                      <td className="p-4 text-muted-foreground">
                        {u._count.projects}
                      </td>
                      <td className="p-4 text-xs text-muted-foreground">
                        {u.lastLoginAt
                          ? new Date(u.lastLoginAt).toLocaleDateString("id-ID", {
                              day: "numeric",
                              month: "short",
                              hour: "2-digit",
                              minute: "2-digit",
                            })
                          : "Never"}
                      </td>
                      <td className="p-4 text-right">
                        {u.role !== "super_admin" && (
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => handleSuspend(u.id, u.status)}
                            className="text-xs"
                          >
                            {u.status === "active" ? "Suspend" : "Activate"}
                          </Button>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </Card>

      <CreateUserDialog
        open={showCreate}
        onOpenChange={setShowCreate}
        brands={brands}
        onCreated={(creds) => {
          setCreatedCreds(creds);
          load();
        }}
      />

      <Dialog open={!!createdCreds} onOpenChange={(o) => !o && setCreatedCreds(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-accent" />
              Akun Berhasil Dibuat
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <p className="text-sm text-muted-foreground">
              Bagikan kredensial ini ke user baru. Mereka akan diminta ganti password
              saat login pertama.
            </p>
            <div className="space-y-2">
              <div>
                <Label className="text-xs text-muted-foreground">Email</Label>
                <div className="flex gap-2">
                  <Input value={createdCreds?.email || ""} readOnly />
                  <Button
                    size="icon"
                    variant="outline"
                    onClick={() => {
                      navigator.clipboard.writeText(createdCreds?.email || "");
                      toast.success("Email disalin");
                    }}
                  >
                    <Copy className="w-4 h-4" />
                  </Button>
                </div>
              </div>
              <div>
                <Label className="text-xs text-muted-foreground">Password Sementara</Label>
                <div className="flex gap-2">
                  <Input value={createdCreds?.password || ""} readOnly className="font-mono" />
                  <Button
                    size="icon"
                    variant="outline"
                    onClick={() => {
                      navigator.clipboard.writeText(createdCreds?.password || "");
                      toast.success("Password disalin");
                    }}
                  >
                    <Copy className="w-4 h-4" />
                  </Button>
                </div>
              </div>
            </div>
            <div className="p-3 rounded-lg bg-accent/10 border border-accent/20 text-xs">
              <p className="flex items-center gap-1.5 text-accent-foreground font-medium">
                <KeyRound className="w-3 h-3" />
                Security Note
              </p>
              <p className="text-muted-foreground mt-1">
                User wajib ganti password saat login pertama. Sistem enforce strong password policy.
              </p>
            </div>
          </div>
          <DialogFooter>
            <Button onClick={() => setCreatedCreds(null)}>Tutup</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function CreateUserDialog({
  open,
  onOpenChange,
  brands,
  onCreated,
}: {
  open: boolean;
  onOpenChange: (b: boolean) => void;
  brands: BrandItem[];
  onCreated: (creds: { email: string; password: string }) => void;
}) {
  const [form, setForm] = useState({
    name: "",
    email: "",
    username: "",
    phone: "",
    role: "editor",
    brandIds: [] as string[],
  });
  const [loading, setLoading] = useState(false);

  const handleSubmit = async () => {
    if (!form.name || !form.email || !form.username) {
      toast.error("Name, email, username wajib");
      return;
    }
    setLoading(true);
    try {
      const res = await fetch("/api/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Gagal membuat user");
        return;
      }
      onCreated({
        email: data.user.email,
        password: data.temporaryPassword,
      });
      toast.success("User dibuat!");
      setForm({
        name: "",
        email: "",
        username: "",
        phone: "",
        role: "editor",
        brandIds: [],
      });
      onOpenChange(false);
    } catch {
      toast.error("Koneksi gagal");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Buat Akun Baru</DialogTitle>
        </DialogHeader>
        <div className="space-y-3">
          <div>
            <Label className="text-xs">Nama Lengkap</Label>
            <Input
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="Budi Editor"
            />
          </div>
          <div>
            <Label className="text-xs">Email</Label>
            <Input
              type="email"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              placeholder="budi@galay.local"
            />
          </div>
          <div>
            <Label className="text-xs">Username</Label>
            <Input
              value={form.username}
              onChange={(e) => setForm({ ...form, username: e.target.value })}
              placeholder="budi_editor"
            />
          </div>
          <div>
            <Label className="text-xs">Phone (opsional)</Label>
            <Input
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              placeholder="+62..."
            />
          </div>
          <div>
            <Label className="text-xs">Role</Label>
            <Select
              value={form.role}
              onValueChange={(v) => setForm({ ...form, role: v })}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {ROLES.filter((r) => r.id !== "super_admin").map((r) => (
                  <SelectItem key={r.id} value={r.id}>
                    {r.badge} {r.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label className="text-xs">Brand Access</Label>
            <div className="space-y-2 max-h-32 overflow-y-auto p-2 border border-border rounded-lg">
              {brands.map((b) => (
                <label
                  key={b.id}
                  className="flex items-center gap-2 text-sm cursor-pointer"
                >
                  <input
                    type="checkbox"
                    checked={form.brandIds.includes(b.id)}
                    onChange={(e) => {
                      setForm({
                        ...form,
                        brandIds: e.target.checked
                          ? [...form.brandIds, b.id]
                          : form.brandIds.filter((id) => id !== b.id),
                      });
                    }}
                    className="rounded"
                  />
                  {b.name}
                </label>
              ))}
            </div>
          </div>
        </div>
        <div className="flex justify-end gap-2 pt-4">
          <Button variant="ghost" onClick={() => onOpenChange(false)}>
            Batal
          </Button>
          <Button
            onClick={handleSubmit}
            disabled={loading}
            className="galay-gradient-bg text-primary-foreground"
          >
            {loading ? "..." : "Buat Akun"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
