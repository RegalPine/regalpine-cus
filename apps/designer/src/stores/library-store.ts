/**
 * Library Store — 传统色彩库收藏。
 *
 * 收藏以 hex 为键持久化到 localStorage（独立于主题配置存储键，避免互相覆盖）。
 */
import { create } from "zustand";

const FAV_KEY = "cus-library-favorites";
const HEX_RE = /^#(?:[\da-f]{3}|[\da-f]{6})$/i;

function normalize(hex: string): string {
  const raw = hex.slice(1).toLowerCase();
  return `#${raw.length === 3 ? raw.split("").map((c) => c + c).join("") : raw}`;
}

function loadFavorites(): string[] {
  try {
    const stored = JSON.parse(localStorage.getItem(FAV_KEY) ?? "[]");
    return Array.isArray(stored)
      ? [...new Set((stored as unknown[]).filter((v): v is string => typeof v === "string" && HEX_RE.test(v)).map(normalize))]
      : [];
  } catch {
    return [];
  }
}

function persist(favorites: string[]) {
  try {
    localStorage.setItem(FAV_KEY, JSON.stringify(favorites));
  } catch {
    /* 隐私模式或配额不足时静默降级为仅内存态 */
  }
}

export interface LibraryState {
  favorites: string[];
  toggleFavorite: (hex: string) => void;
  clearFavorites: () => void;
}

export const useLibraryStore = create<LibraryState>((set) => ({
  favorites: loadFavorites(),
  toggleFavorite: (hex) =>
    set((state) => {
      const key = normalize(hex);
      const favorites = state.favorites.includes(key)
        ? state.favorites.filter((h) => h !== key)
        : [...state.favorites, key];
      persist(favorites);
      return { favorites };
    }),
  clearFavorites: () => {
    persist([]);
    set({ favorites: [] });
  },
}));
