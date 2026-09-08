"use client";

import { useEffect } from "react";
import { useSessionStore } from "@/stores/session";
import { useUIStore } from "@/stores/ui";
import { Sidebar } from "@/components/galay/sidebar";
import { LoginScreen } from "@/components/galay/login-screen";
import { Dashboard } from "@/components/galay/dashboard/dashboard";
import { GuidePage } from "@/components/galay/dashboard/guide-page";
import { CreateProject } from "@/components/galay/projects/create-project";
import { ProjectView } from "@/components/galay/projects/project-view";
import { AdminUsers } from "@/components/galay/admin/admin-users";
import { AdminBrands } from "@/components/galay/admin/admin-brands";
import { AdminMusic } from "@/components/galay/admin/admin-music";
import { AdminOverlays } from "@/components/galay/admin/admin-overlays";
import { AdminAudit } from "@/components/galay/admin/admin-audit";
import { Loader2 } from "lucide-react";

export default function Home() {
  const { user, loading, initialized, fetchUser } = useSessionStore();
  const { view } = useUIStore();

  useEffect(() => {
    if (!initialized) {
      fetchUser();
    }
  }, [initialized, fetchUser]);

  // Initial loading state
  if (!initialized || loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="w-8 h-8 animate-spin mx-auto text-primary" />
          <p className="text-xs text-muted-foreground mt-3 uppercase tracking-wider">
            Loading Galay
          </p>
        </div>
      </div>
    );
  }

  // Not authenticated → show login
  if (!user) {
    return <LoginScreen />;
  }

  // Authenticated → show app shell with current view
  return (
    <div className="min-h-screen flex">
      <Sidebar />
      <main className="flex-1 min-w-0 overflow-x-hidden">
        {view === "dashboard" && <Dashboard />}
        {view === "project_new" && <CreateProject />}
        {view === "project_view" && <ProjectView />}
        {view === "guide" && <GuidePage />}
        {view === "admin_users" && <AdminUsers />}
        {view === "admin_brands" && <AdminBrands />}
        {view === "admin_music" && <AdminMusic />}
        {view === "admin_overlays" && <AdminOverlays />}
        {view === "admin_audit" && <AdminAudit />}
      </main>
    </div>
  );
}
