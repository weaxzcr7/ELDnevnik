import React from 'react';
import {
  Home,
  CalendarDays,
  BookOpenCheck,
  Star,
  LayoutGrid,
  Search,
  Settings,
  SlidersHorizontal,
} from 'lucide-react';
import type { MainTab } from '../types';
import type { DockStyle, SideButtonMode } from '../utils/theme';

interface BottomDockProps {
  activeTab: MainTab;
  onChangeTab: (tab: MainTab) => void;
  dockStyle: DockStyle;
  sideButton: SideButtonMode;
  onSideAction: () => void;
  unreadCount: number;
  activeHomeworkCount: number;
}

const TABS: Array<{ id: MainTab; label: string; icon: React.FC<{ className?: string }> }> = [
  { id: 'home', label: 'Главная', icon: Home },
  { id: 'schedule', label: 'Уроки', icon: CalendarDays },
  { id: 'homework', label: 'ДЗ', icon: BookOpenCheck },
  { id: 'grades', label: 'Оценки', icon: Star },
  { id: 'hub', label: 'Ещё', icon: LayoutGrid },
];

export const BottomDock: React.FC<BottomDockProps> = ({
  activeTab,
  onChangeTab,
  dockStyle,
  sideButton,
  onSideAction,
  unreadCount,
  activeHomeworkCount,
}) => {
  const SideIcon =
    sideButton === 'search'
      ? Search
      : sideButton === 'settings'
        ? SlidersHorizontal
        : Settings;

  if (dockStyle === 'segments') {
    return (
      <div className="fixed bottom-0 inset-x-0 z-40 px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-2 pointer-events-none">
        <div className="max-w-md mx-auto pointer-events-auto m3-card-elevated rounded-[26px] p-1.5 shadow-2xl grid grid-cols-5 gap-1">
          {TABS.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            const badge =
              tab.id === 'homework' && activeHomeworkCount > 0
                ? activeHomeworkCount
                : tab.id === 'hub' && unreadCount > 0
                  ? unreadCount
                  : 0;

            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => onChangeTab(tab.id)}
                className={`relative flex flex-col items-center justify-center py-2 rounded-[20px] transition-all ${
                  active ? 'm3-pill-active font-semibold' : 'opacity-75 hover:opacity-100'
                }`}
              >
                <Icon className="w-5 h-5" />
                <span className="text-[11px] mt-0.5">{tab.label}</span>
                {badge > 0 && !active && (
                  <span
                    className="absolute top-1.5 right-3 min-w-4 h-4 px-1 rounded-full text-[10px] font-bold flex items-center justify-center"
                    style={{ backgroundColor: 'var(--m3-accent)', color: 'var(--m3-on-accent)' }}
                  >
                    {badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  return (
    <div className="fixed bottom-0 inset-x-0 z-40 px-3 pb-[max(0.85rem,env(safe-area-inset-bottom))] pt-2 pointer-events-none">
      <div className="max-w-md mx-auto flex items-center gap-2.5 justify-center pointer-events-auto">
        <nav className="flex-1 m3-card-elevated rounded-full p-1.5 shadow-2xl flex items-center justify-between gap-1">
          {TABS.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            const badge =
              tab.id === 'homework' && activeHomeworkCount > 0
                ? activeHomeworkCount
                : tab.id === 'hub' && unreadCount > 0
                  ? unreadCount
                  : 0;

            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => onChangeTab(tab.id)}
                className={`relative flex items-center justify-center gap-1.5 py-2.5 rounded-full transition-all duration-200 ${
                  active
                    ? 'm3-pill-active px-3.5 font-semibold shadow-sm'
                    : 'px-2.5 opacity-75 hover:opacity-100'
                }`}
                aria-label={tab.label}
              >
                <Icon className="w-5 h-5 shrink-0" />
                {active && <span className="text-xs whitespace-nowrap">{tab.label}</span>}
                {badge > 0 && !active && (
                  <span
                    className="absolute top-1 right-1 min-w-4 h-4 px-1 rounded-full text-[10px] font-bold flex items-center justify-center"
                    style={{ backgroundColor: 'var(--m3-accent)', color: 'var(--m3-on-accent)' }}
                  >
                    {badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {sideButton !== 'hidden' && (
          <button
            type="button"
            onClick={onSideAction}
            className="w-13 h-13 rounded-full m3-card-elevated shadow-2xl flex items-center justify-center shrink-0 transition-transform active:scale-95 hover:border-white/25"
            aria-label="Быстрое действие"
          >
            <SideIcon className="w-5 h-5" style={{ color: 'var(--m3-accent)' }} />
          </button>
        )}
      </div>
    </div>
  );
};
