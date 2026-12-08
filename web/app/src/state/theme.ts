import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export type ThemePresetId = 'obsidian' | 'aurora' | 'ember' | 'crimson';
export type AppearanceMode = 'dark' | 'light' | 'system';

export interface ThemePreset {
  id: ThemePresetId;
  name: string;
  tagline: string;
  swatches: [string, string, string];
}

export const THEME_PRESETS: ThemePreset[] = [
  {
    id: 'obsidian',
    name: 'Obsidian Pulse',
    tagline: 'Midnight indigo glass & cyan highlights',
    swatches: ['#090b12', '#6366f1', '#22d3ee'],
  },
  {
    id: 'aurora',
    name: 'Aurora Slate',
    tagline: 'Deep ocean slate & emerald-teal glow',
    swatches: ['#071210', '#10b981', '#2dd4bf'],
  },
  {
    id: 'ember',
    name: 'Velvet Ember',
    tagline: 'Warm studio charcoal & amber-coral',
    swatches: ['#130d0b', '#f97316', '#fb7185'],
  },
  {
    id: 'crimson',
    name: 'Classic Studio',
    tagline: 'Neutral obsidian & vivid crimson accent',
    swatches: ['#111216', '#fa2d48', '#fb7185'],
  },
];

const STORAGE_KEY = 'pulsewave:theme';

function resolveColorMode(appearance: AppearanceMode): 'dark' | 'light' {
  if (appearance === 'dark' || appearance === 'light') return appearance;
  if (typeof matchMedia === 'function' && matchMedia('(prefers-color-scheme: dark)').matches) return 'dark';
  return 'light';
}

export function applyThemeToDom(preset: ThemePresetId, appearance: AppearanceMode): void {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  root.dataset.theme = preset;
  root.dataset.appearance = appearance;
  root.dataset.colorMode = resolveColorMode(appearance);
}

interface ThemeState {
  preset: ThemePresetId;
  appearance: AppearanceMode;
  setPreset: (preset: ThemePresetId) => void;
  setAppearance: (appearance: AppearanceMode) => void;
}

export const useTheme = create<ThemeState>()(
  persist(
    (set, get) => ({
      preset: 'obsidian',
      appearance: 'dark',
      setPreset: (preset) => {
        applyThemeToDom(preset, get().appearance);
        set({ preset });
      },
      setAppearance: (appearance) => {
        applyThemeToDom(get().preset, appearance);
        set({ appearance });
      },
    }),
    {
      name: STORAGE_KEY,
      version: 1,
      onRehydrateStorage: () => (state) => {
        if (state) applyThemeToDom(state.preset, state.appearance);
      },
    },
  ),
);

// Sync immediately on module load and whenever the OS color scheme changes in System mode.
const initial = useTheme.getState();
applyThemeToDom(initial.preset, initial.appearance);

if (typeof matchMedia === 'function') {
  const media = matchMedia('(prefers-color-scheme: dark)');
  media.addEventListener?.('change', () => {
    const state = useTheme.getState();
    if (state.appearance === 'system') applyThemeToDom(state.preset, state.appearance);
  });
}
