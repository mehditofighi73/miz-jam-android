import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import type { Player } from "@/lib/party/types";

export const THEMES = [
  { id: "lapis", label: "لاجورد", bg: "#0d1433" },
  { id: "firouzeh", label: "فیروزه", bg: "#04282b" },
  { id: "anar", label: "انار", bg: "#2a0b16" },
] as const;
export type Theme = (typeof THEMES)[number]["id"];

type PartyState = {
  theme: Theme;
  cycleTheme: () => void;
  players: Player[];
  sound: boolean;
  hydrated: boolean;
  addPlayer: (name: string) => string | null;
  removePlayer: (id: string) => void;
  movePlayer: (id: string, dir: -1 | 1) => void;
  addLaughs: (ids: string[], n?: number) => void;
  resetLaughs: () => void;
  clearPlayers: () => void;
  toggleSound: () => void;
};

const memoryStorage = {
  getItem: () => null,
  setItem: () => {},
  removeItem: () => {},
};

function cleanName(raw: string) {
  return raw.replace(/ي/g, "ی").replace(/ك/g, "ک").trim().replace(/\s+/g, " ");
}

export const useParty = create<PartyState>()(
  persist(
    (set, get) => ({
      players: [],
      theme: "lapis" as Theme,
      cycleTheme: () => {
        const i = THEMES.findIndex((t) => t.id === get().theme);
        set({ theme: THEMES[(i + 1) % THEMES.length]!.id });
      },
      sound: true,
      hydrated: false,
      addPlayer: (raw) => {
        const name = cleanName(raw);
        if (name.length < 2) return "اسم حداقل دو حرف باشد.";
        if (name.length > 12) return "اسم را کوتاه‌تر بنویس. حداکثر دوازده حرف.";
        if (get().players.length >= 8) return "دور این میز حداکثر هشت نفر جا می‌شوند.";
        const key = name.replace(/\u200c/g, "");
        if (get().players.some((p) => p.name.replace(/\u200c/g, "") === key)) {
          return "این اسم قبلاً نشسته.";
        }
        set({
          players: [...get().players, { id: crypto.randomUUID(), name, laughs: 0 }],
        });
        return null;
      },
      removePlayer: (id) => set({ players: get().players.filter((p) => p.id !== id) }),
      movePlayer: (id, dir) => {
        const list = [...get().players];
        const index = list.findIndex((p) => p.id === id);
        const next = index + dir;
        if (index < 0 || next < 0 || next >= list.length) return;
        const current = list[index]!;
        list[index] = list[next]!;
        list[next] = current;
        set({ players: list });
      },
      addLaughs: (ids, n = 1) =>
        set({
          players: get().players.map((p) =>
            ids.includes(p.id) ? { ...p, laughs: p.laughs + n } : p,
          ),
        }),
      resetLaughs: () =>
        set({ players: get().players.map((p) => ({ ...p, laughs: 0 })) }),
      clearPlayers: () => set({ players: [] }),
      toggleSound: () => set({ sound: !get().sound }),
    }),
    {
      name: "miz-jam-v1",
      skipHydration: true,
      partialize: (state) => ({ players: state.players, sound: state.sound, theme: state.theme }),
      storage: createJSONStorage(() =>
        typeof window === "undefined" ? memoryStorage : localStorage,
      ),
    },
  ),
);
