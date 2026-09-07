"use client";

import { useEffect } from "react";
import {
  LayoutDashboard,
  FolderPlus,
  Users,
  Building2,
  Music,
  Image as ImageIcon,
  ScrollText,
  BookOpen,
  LogOut,
  ChevronLeft,
  ChevronRight,
  Sparkles,
} from "lucide-react";
import { GalayLogo } from "./galay-logo";
import { useSessionStore } from "@/stores/session";
import { useUIStore, type AppView } from "@/stores/ui";
import { useGalayTheme } from "./theme-provider";
import { ROLES } from "@/lib/galay/constants";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Moon, Sun } from "lucide-react";

interface NavItem {
  view: AppView;
  label: string;
  icon: typeof LayoutDashboard;
  roles: string[];
  section: "main" | "admin";
}

const NAV_ITEMS: NavItem[] = [
  { view: "dashboard", label: "Dashboard", icon: LayoutDashboard, roles: ["super_admin", "editor", "viewer"], section: "main" },
  { view: "project_new", label: "Project Baru", icon: FolderPlus, roles: ["super_admin", "editor"], section: "main" },
  { view: "guide", label: "Panduan 1-2-3", icon: BookOpen, roles: ["super_admin", "editor", "viewer"], section: "main" },
  { view: "admin_users", label: "User Management", icon: Users, roles: ["super_admin"], section: "admin" },
  { view: "admin_brands", label: "Brand Library", icon: Building2, roles: ["super_admin"], section: "admin" },
  { view: "admin_music", label: "Music Library", icon: Music, roles: ["super_admin"], section: "admin" },
  { view: "admin_overlays", label: "Overlay Library", icon: ImageIcon, roles: ["super_admin"], section: "admin" },
  { view: "admin_audit", label: "Audit Log", icon: ScrollText, roles: ["super_admin"], section: "admin" },
];

export function Sidebar() {
  const { user, logout } = useSessionStore();
  const { view, setView, sidebarCollapsed, toggleSidebar } = useUIStore();
  const { theme, toggleTheme } = useGalayTheme();

  if (!user) return null;

  const visibleItems = NAV_ITEMS.filter((item) =>
    item.roles.includes(user.role)
  );
  const mainItems = visibleItems.filter((i) => i.section === "main");
  const adminItems = visibleItems.filter((i) => i.section === "admin");
  const roleInfo = ROLES.find((r) => r.id === user.role);

  return (
    <aside
      className={cn(
        "shrink-0 border-r border-border/50 bg-sidebar/80 backdrop-blur-xl flex flex-col transition-all duration-300",
        sidebarCollapsed ? "w-[68px]" : "w-[260px]"
      )}
    >
      {/* Logo Header */}
      <div className="p-4 border-b border-border/50 flex items-center justify-between">
        {!sidebarCollapsed && <GalayLogo size={32} showText />}
        {sidebarCollapsed && <GalayLogo size={32} />}
        <button
          onClick={toggleSidebar}
          className="text-muted-foreground hover:text-foreground transition p-1 rounded-md hover:bg-accent/10"
          aria-label="Toggle sidebar"
        >
          {sidebarCollapsed ? (
            <ChevronRight className="w-4 h-4" />
          ) : (
            <ChevronLeft className="w-4 h-4" />
          )}
        </button>
      </div>

      {/* Nav */}
      <nav className="flex-1 overflow-y-auto p-3 space-y-1">
        {!sidebarCollapsed && (
          <p className="px-2 py-2 text-[10px] uppercase tracking-[0.2em] text-muted-foreground/70 font-semibold">
            Workspace
          </p>
        )}
        {mainItems.map((item) => {
          const Icon = item.icon;
          const active = view === item.view;
          return (
            <button
              key={item.view}
              onClick={() => setView(item.view)}
              className={cn(
                "w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition group",
                active
                  ? "galay-gradient-bg text-primary-foreground shadow-lg shadow-primary/20"
                  : "text-muted-foreground hover:text-foreground hover:bg-accent/10",
                sidebarCollapsed && "justify-center"
              )}
              title={sidebarCollapsed ? item.label : undefined}
            >
              <Icon className="w-4 h-4 shrink-0" />
              {!sidebarCollapsed && <span className="truncate">{item.label}</span>}
            </button>
          );
        })}

        {adminItems.length > 0 && (
          <>
            {!sidebarCollapsed && (
              <p className="px-2 py-2 pt-5 text-[10px] uppercase tracking-[0.2em] text-muted-foreground/70 font-semibold">
                Super Admin
              </p>
            )}
            {sidebarCollapsed && <div className="h-3" />}
            {adminItems.map((item) => {
              const Icon = item.icon;
              const active = view === item.view;
              return (
                <button
                  key={item.view}
                  onClick={() => setView(item.view)}
                  className={cn(
                    "w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition group",
                    active
                      ? "bg-accent/20 text-accent-foreground border border-accent/30"
                      : "text-muted-foreground hover:text-foreground hover:bg-accent/10",
                    sidebarCollapsed && "justify-center"
                  )}
                  title={sidebarCollapsed ? item.label : undefined}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  {!sidebarCollapsed && <span className="truncate">{item.label}</span>}
                </button>
              );
            })}
          </>
        )}
      </nav>

      {/* Footer: User info & logout */}
      <div className="p-3 border-t border-border/50 space-y-2">
        <button
          onClick={toggleTheme}
          className={cn(
            "w-full flex items-center gap-3 px-3 py-2 rounded-lg text-xs text-muted-foreground hover:text-foreground hover:bg-accent/10 transition",
            sidebarCollapsed && "justify-center"
          )}
        >
          {theme === "dark" ? (
            <Sun className="w-4 h-4" />
          ) : (
            <Moon className="w-4 h-4" />
          )}
          {!sidebarCollapsed && <span>{theme === "dark" ? "Light Mode" : "Dark Mode"}</span>}
        </button>

        <div
          className={cn(
            "flex items-center gap-3 p-2 rounded-lg bg-card/40 border border-border/30",
            sidebarCollapsed && "justify-center"
          )}
        >
          <div className="w-8 h-8 rounded-full galay-gradient-bg flex items-center justify-center text-xs font-bold text-primary-foreground shrink-0">
            {user.name.charAt(0).toUpperCase()}
          </div>
          {!sidebarCollapsed && (
            <div className="flex-1 min-w-0">
              <p className="text-xs font-medium truncate">{user.name}</p>
              <p className="text-[10px] text-muted-foreground flex items-center gap-1">
                <span>{roleInfo?.badge}</span>
                <span className="truncate">{roleInfo?.name}</span>
              </p>
            </div>
          )}
          <button
            onClick={logout}
            className={cn(
              "text-muted-foreground hover:text-destructive transition p-1",
              sidebarCollapsed && "absolute"
            )}
            title="Logout"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>
    </aside>
  );
}
