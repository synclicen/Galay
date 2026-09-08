"use client";

import { create } from "zustand";

export type AppView =
  | "dashboard"
  | "project_new"
  | "project_view"
  | "admin_users"
  | "admin_brands"
  | "admin_music"
  | "admin_overlays"
  | "admin_audit"
  | "guide";

interface ProjectState {
  projectId: string | null;
}

interface UIState {
  view: AppView;
  activeProjectId: string | null;
  sidebarCollapsed: boolean;
  setView: (v: AppView) => void;
  openProject: (id: string) => void;
  closeProject: () => void;
  toggleSidebar: () => void;
  setSidebarCollapsed: (b: boolean) => void;
}

export const useUIStore = create<UIState>((set) => ({
  view: "dashboard",
  activeProjectId: null,
  sidebarCollapsed: false,
  setView: (view) => set({ view, activeProjectId: null }),
  openProject: (id) => set({ view: "project_view", activeProjectId: id }),
  closeProject: () => set({ view: "dashboard", activeProjectId: null }),
  toggleSidebar: () =>
    set((s) => ({ sidebarCollapsed: !s.sidebarCollapsed })),
  setSidebarCollapsed: (sidebarCollapsed) => set({ sidebarCollapsed }),
}));
