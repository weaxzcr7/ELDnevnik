export type AccentKey = 'sakura' | 'monet' | 'indigo' | 'emerald' | 'amber' | 'crimson';
export type DockStyle = 'capsule' | 'segments';
export type SideButtonMode = 'search' | 'settings' | 'menu' | 'hidden';
export type WallpaperKey = 'none' | 'scarlet-sails' | 'neva-nights' | 'winter-palace';

export interface ThemeSettings {
  mode: 'dark' | 'light';
  accent: AccentKey;
  dockStyle: DockStyle;
  sideButton: SideButtonMode;
  wallpaper: WallpaperKey;
  customWallpaperDataUrl?: string;
  bgDim: number; // 0 - 80
  bgBlur: number; // 0 - 20
  translucentCards: boolean;
  cardOpacity: number; // 55 - 100
  anonymizeRanking: boolean;
}

export const ACCENT_PALETTES: Record<
  AccentKey,
  {
    name: string;
    primary: string;
    primaryDark: string;
    onPrimary: string;
    container: string;
    containerLight: string;
    ring: string;
  }
> = {
  sakura: {
    name: 'Сакура',
    primary: '#F4A3C4',
    primaryDark: '#C84B82',
    onPrimary: '#3B0722',
    container: '#4B2136',
    containerLight: '#FCE7F3',
    ring: 'rgba(244, 163, 196, 0.35)',
  },
  monet: {
    name: 'Монет',
    primary: '#D0BCFF',
    primaryDark: '#7C3AED',
    onPrimary: '#2E1065',
    container: '#3B2D59',
    containerLight: '#EDE9FE',
    ring: 'rgba(208, 188, 255, 0.35)',
  },
  indigo: {
    name: 'Нева',
    primary: '#93C5FD',
    primaryDark: '#2563EB',
    onPrimary: '#0B2545',
    container: '#1E3454',
    containerLight: '#DBEAFE',
    ring: 'rgba(147, 197, 253, 0.35)',
  },
  emerald: {
    name: 'Изумруд',
    primary: '#6EE7B7',
    primaryDark: '#059669',
    onPrimary: '#022C22',
    container: '#173E35',
    containerLight: '#D1FAE5',
    ring: 'rgba(110, 231, 183, 0.35)',
  },
  amber: {
    name: 'Янтарь',
    primary: '#FCD34D',
    primaryDark: '#D97706',
    onPrimary: '#451A03',
    container: '#453017',
    containerLight: '#FEF3C7',
    ring: 'rgba(252, 211, 77, 0.35)',
  },
  crimson: {
    name: 'Алые паруса',
    primary: '#FDA4AF',
    primaryDark: '#E11D48',
    onPrimary: '#4C0519',
    container: '#521B2B',
    containerLight: '#FFE4E6',
    ring: 'rgba(253, 164, 175, 0.35)',
  },
};

export const WALLPAPERS: Record<WallpaperKey, { name: string; gradient: string }> = {
  none: {
    name: 'Без обоев',
    gradient: 'none',
  },
  'scarlet-sails': {
    name: 'Алые паруса',
    gradient:
      'radial-gradient(circle at 20% 15%, rgba(244, 63, 94, 0.32), transparent 52%), radial-gradient(circle at 82% 72%, rgba(99, 102, 241, 0.25), transparent 55%), linear-gradient(160deg, #1E1320 0%, #12101A 55%, #1F1222 100%)',
  },
  'neva-nights': {
    name: 'Белые ночи',
    gradient:
      'radial-gradient(circle at 75% 18%, rgba(56, 189, 248, 0.28), transparent 48%), radial-gradient(circle at 18% 82%, rgba(168, 85, 247, 0.24), transparent 52%), linear-gradient(165deg, #0F172A 0%, #141118 60%, #1E1B4B 100%)',
  },
  'winter-palace': {
    name: 'Зимний сад',
    gradient:
      'radial-gradient(circle at 30% 20%, rgba(16, 185, 129, 0.26), transparent 50%), radial-gradient(circle at 80% 80%, rgba(245, 158, 11, 0.18), transparent 50%), linear-gradient(160deg, #0D1F1C 0%, #141418 55%, #172026 100%)',
  },
};

export const DEFAULT_THEME: ThemeSettings = {
  mode: 'dark',
  accent: 'sakura',
  dockStyle: 'capsule',
  sideButton: 'search',
  wallpaper: 'scarlet-sails',
  bgDim: 35,
  bgBlur: 0,
  translucentCards: true,
  cardOpacity: 88,
  anonymizeRanking: false,
};

const STORAGE_KEY = 'spb-dnevnik-theme-v1';

export function loadThemeSettings(): ThemeSettings {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_THEME;
    return { ...DEFAULT_THEME, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_THEME;
  }
}

export function saveThemeSettings(settings: ThemeSettings) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
  } catch {
    // ignore storage quota errors
  }
}
