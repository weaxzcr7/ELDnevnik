import React, { useCallback, useEffect, useState } from 'react';
import type { DiaryData, HubSection, MainTab } from './types';
import {
  ACCENT_PALETTES,
  WALLPAPERS,
  loadThemeSettings,
  saveThemeSettings,
  type ThemeSettings,
} from './utils/theme';
import { LoginScreen } from './components/LoginScreen';
import { BottomDock } from './components/BottomDock';
import { HomeScreen } from './components/HomeScreen';
import { ScheduleScreen } from './components/ScheduleScreen';
import { HomeworkScreen } from './components/HomeworkScreen';
import { GradesScreen } from './components/GradesScreen';
import { HubScreen } from './components/HubScreen';
import { GlobalSearchModal } from './components/GlobalSearchModal';

const CACHE_KEY = 'spb-dnevnik-offline-cache-v1';

export const App: React.FC = () => {
  const [theme, setTheme] = useState<ThemeSettings>(() => loadThemeSettings());
  const [diary, setDiary] = useState<DiaryData | null>(() => {
    try {
      const cached = localStorage.getItem(CACHE_KEY);
      return cached ? JSON.parse(cached) : null;
    } catch {
      return null;
    }
  });
  const [authMode, setAuthMode] = useState<'loading' | 'guest' | 'authenticated'>('loading');
  const [isOffline, setIsOffline] = useState(!navigator.onLine);
  const [activeTab, setActiveTab] = useState<MainTab>('home');
  const [hubSection, setHubSection] = useState<HubSection>('menu');
  const [selectedSubjectId, setSelectedSubjectId] = useState<string | null>(null);
  const [searchOpen, setSearchOpen] = useState(false);

  // Apply Expressive CSS variables dynamically
  useEffect(() => {
    const palette = ACCENT_PALETTES[theme.accent];
    const root = document.documentElement;
    if (theme.mode === 'light') {
      root.classList.add('theme-light');
      root.style.setProperty('--m3-accent', palette.primaryDark);
      root.style.setProperty('--m3-on-accent', '#FFFFFF');
      root.style.setProperty('--m3-accent-container', palette.containerLight);
    } else {
      root.classList.remove('theme-light');
      root.style.setProperty('--m3-accent', palette.primary);
      root.style.setProperty('--m3-on-accent', palette.onPrimary);
      root.style.setProperty('--m3-accent-container', palette.container);
    }
    root.style.setProperty('--m3-card-alpha', (theme.cardOpacity / 100).toFixed(2));
  }, [theme]);

  const updateTheme = useCallback((patch: Partial<ThemeSettings>) => {
    setTheme((prev) => {
      const next = { ...prev, ...patch };
      saveThemeSettings(next);
      return next;
    });
  }, []);

  const loadDiary = useCallback(async () => {
    try {
      const res = await fetch('/api/diary');
      if (!res.ok) throw new Error('Network error');
      const json = await res.json();
      if (json.authMode === 'guest') {
        setAuthMode('guest');
        return;
      }
      setDiary(json.data);
      setAuthMode('authenticated');
      setIsOffline(false);
      localStorage.setItem(CACHE_KEY, JSON.stringify(json.data));
    } catch {
      setIsOffline(true);
      if (diary) {
        setAuthMode('authenticated');
      } else {
        setAuthMode('guest');
      }
    }
  }, [diary]);

  useEffect(() => {
    void loadDiary();
    const onOnline = () => {
      setIsOffline(false);
      void loadDiary();
    };
    const onOffline = () => setIsOffline(true);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  const handleToggleHomework = async (id: string) => {
    if (!diary) return;
    // Optimistic update + cache update
    const updated: DiaryData = {
      ...diary,
      homeworks: diary.homeworks.map((h) =>
        h.id === id ? { ...h, completed: !h.completed } : h
      ),
    };
    setDiary(updated);
    localStorage.setItem(CACHE_KEY, JSON.stringify(updated));

    try {
      await fetch(`/api/homework/${encodeURIComponent(id)}/toggle`, { method: 'POST' });
    } catch {
      // Offline optimistic state remains cached
    }
  };

  const handleUpdateMealLimit = async (limit: number) => {
    if (!diary) return;
    const updated: DiaryData = {
      ...diary,
      meals: { ...diary.meals, dailyLimit: limit },
    };
    setDiary(updated);
    localStorage.setItem(CACHE_KEY, JSON.stringify(updated));
    try {
      await fetch('/api/meals/limit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ limit }),
      });
    } catch {
      // ignore offline
    }
  };

  const handleMarkAllRead = async () => {
    if (!diary) return;
    const updated: DiaryData = {
      ...diary,
      notifications: diary.notifications.map((n) => ({ ...n, unread: false })),
    };
    setDiary(updated);
    localStorage.setItem(CACHE_KEY, JSON.stringify(updated));
    try {
      await fetch('/api/notifications/read-all', { method: 'POST' });
    } catch {
      // ignore offline
    }
  };

  const handleLogout = async () => {
    try {
      await fetch('/api/auth/logout', { method: 'POST' });
    } catch {
      // ignore
    }
    localStorage.removeItem(CACHE_KEY);
    setDiary(null);
    setAuthMode('guest');
    setActiveTab('home');
    setHubSection('menu');
    setSelectedSubjectId(null);
  };

  const handleSelectChild = async (childId: string) => {
    try {
      await fetch('/api/student/select', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ childId }),
      });
      await loadDiary();
    } catch {
      // ignore offline
    }
  };

  const handleSelectSubject = (subjectId: string) => {
    setSelectedSubjectId(subjectId);
    setActiveTab('grades');
  };

  const handleNavigateHub = (section: HubSection) => {
    setHubSection(section);
    setActiveTab('hub');
  };

  const handleSideAction = () => {
    if (theme.sideButton === 'search') {
      setSearchOpen(true);
    } else if (theme.sideButton === 'settings') {
      setHubSection('appearance');
      setActiveTab('hub');
    } else if (theme.sideButton === 'menu') {
      setHubSection('menu');
      setActiveTab('hub');
    }
  };

  const backgroundStyle: React.CSSProperties = theme.customWallpaperDataUrl
    ? {
        backgroundImage: `url(${theme.customWallpaperDataUrl})`,
        backgroundSize: 'cover',
        backgroundPosition: 'center',
      }
    : {
        backgroundImage: WALLPAPERS[theme.wallpaper].gradient,
      };

  return (
    <div className="relative min-h-dvh">
      {/* Wallpaper & Dim/Blur Layer */}
      <div
        className="fixed inset-0 -z-20 transition-all duration-300"
        style={{
          ...backgroundStyle,
          filter: theme.bgBlur > 0 ? `blur(${theme.bgBlur}px)` : undefined,
          transform: theme.bgBlur > 0 ? 'scale(1.06)' : undefined,
        }}
      />
      <div
        className="fixed inset-0 -z-10 pointer-events-none"
        style={{
          backgroundColor:
            theme.mode === 'light'
              ? `rgba(246, 242, 247, ${Math.max(0.55, theme.bgDim / 100)})`
              : `rgba(12, 10, 15, ${theme.bgDim / 100})`,
        }}
      />

      {authMode === 'loading' && !diary ? (
        <div className="min-h-dvh flex items-center justify-center">
          <div className="w-10 h-10 rounded-full border-2 border-white/20 border-t-pink-300 animate-spin" />
        </div>
      ) : authMode === 'guest' || !diary ? (
        <LoginScreen onSuccess={loadDiary} />
      ) : (
        <>
          <main className="max-w-md mx-auto px-3.5 pt-4 pb-28">
            {activeTab === 'home' && (
              <HomeScreen
                diary={diary}
                isOffline={isOffline}
                onNavigateTab={(tab) => {
                  setSelectedSubjectId(null);
                  setActiveTab(tab);
                }}
                onNavigateHub={handleNavigateHub}
                onToggleHomework={handleToggleHomework}
                onSelectSubject={handleSelectSubject}
                onSelectChild={handleSelectChild}
              />
            )}

            {activeTab === 'schedule' && (
              <ScheduleScreen
                diary={diary}
                onSelectSubject={handleSelectSubject}
                onOpenCalendar={() => handleNavigateHub('calendar')}
              />
            )}

            {activeTab === 'homework' && (
              <HomeworkScreen diary={diary} onToggleHomework={handleToggleHomework} />
            )}

            {activeTab === 'grades' && (
              <GradesScreen
                diary={diary}
                selectedSubjectId={selectedSubjectId}
                onSelectSubject={setSelectedSubjectId}
              />
            )}

            {activeTab === 'hub' && (
              <HubScreen
                diary={diary}
                section={hubSection}
                onChangeSection={setHubSection}
                theme={theme}
                onUpdateTheme={updateTheme}
                onUpdateMealLimit={handleUpdateMealLimit}
                onMarkAllRead={handleMarkAllRead}
                onSelectChild={handleSelectChild}
                onLogout={handleLogout}
              />
            )}
          </main>

          <BottomDock
            activeTab={activeTab}
            onChangeTab={(tab) => {
              if (tab === 'hub') setHubSection('menu');
              if (tab !== 'grades') setSelectedSubjectId(null);
              setActiveTab(tab);
            }}
            dockStyle={theme.dockStyle}
            sideButton={theme.sideButton}
            onSideAction={handleSideAction}
            unreadCount={diary.notifications.filter((n) => n.unread).length}
            activeHomeworkCount={diary.homeworks.filter((h) => !h.completed).length}
          />

          <GlobalSearchModal
            open={searchOpen}
            onClose={() => setSearchOpen(false)}
            diary={diary}
            onSelectSubject={handleSelectSubject}
            onGoHomework={() => setActiveTab('homework')}
            onGoPortfolio={() => handleNavigateHub('portfolio')}
          />
        </>
      )}
    </div>
  );
};

export default App;
