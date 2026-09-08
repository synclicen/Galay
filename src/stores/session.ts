"use client";

import { create } from "zustand";

export interface GalayUser {
  id: string;
  email: string;
  username: string;
  name: string;
  role: "super_admin" | "editor" | "viewer";
  status: string;
  avatar?: string | null;
  phone?: string | null;
  mustChangePwd: boolean;
  storageQuotaGb: number;
  lastLoginAt: string | null;
}

interface SessionState {
  user: GalayUser | null;
  loading: boolean;
  initialized: boolean;
  setUser: (u: GalayUser | null) => void;
  setLoading: (b: boolean) => void;
  setInitialized: (b: boolean) => void;
  fetchUser: () => Promise<void>;
  logout: () => Promise<void>;
}

export const useSessionStore = create<SessionState>((set) => ({
  user: null,
  loading: true,
  initialized: false,
  setUser: (user) => set({ user, loading: false }),
  setLoading: (loading) => set({ loading }),
  setInitialized: (initialized) => set({ initialized }),
  fetchUser: async () => {
    try {
      set({ loading: true });
      const res = await fetch("/api/auth/me");
      const data = await res.json();
      set({
        user: data.user || null,
        loading: false,
        initialized: true,
      });
    } catch {
      set({ user: null, loading: false, initialized: true });
    }
  },
  logout: async () => {
    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } catch {
      // ignore
    }
    set({ user: null });
  },
}));
