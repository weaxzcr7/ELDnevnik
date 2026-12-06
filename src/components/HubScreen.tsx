import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Award,
  BarChart3,
  Bell,
  Calendar,
  CheckCheck,
  ChevronRight,
  CreditCard,
  DoorOpen,
  Eye,
  EyeOff,
  LogOut,
  Palette,
  ShieldCheck,
  Sparkles,
  Trophy,
  Upload,
  Utensils,
} from 'lucide-react';
import type { DiaryData, HubSection } from '../types';
import {
  ACCENT_PALETTES,
  WALLPAPERS,
  type AccentKey,
  type DockStyle,
  type SideButtonMode,
  type ThemeSettings,
  type WallpaperKey,
} from '../utils/theme';
import { calcAverage, getPeriodGrades } from '../utils/grades';

interface HubScreenProps {
  diary: DiaryData;
  section: HubSection;
  onChangeSection: (section: HubSection) => void;
  theme: ThemeSettings;
  onUpdateTheme: (patch: Partial<ThemeSettings>) => void;
  onUpdateMealLimit: (limit: number) => void;
  onMarkAllRead: () => void;
  onSelectChild: (childId: string) => void;
  onLogout: () => void;
}

export const HubScreen: React.FC<HubScreenProps> = ({
  diary,
  section,
  onChangeSection,
  theme,
  onUpdateTheme,
  onUpdateMealLimit,
  onMarkAllRead,
  onSelectChild,
  onLogout,
}) => {
  if (section !== 'menu') {
    return (
      <div className="space-y-4 animate-expressive">
        <button
          type="button"
          onClick={() => onChangeSection('menu')}
          className="inline-flex items-center gap-2 px-3.5 py-2 rounded-full m3-card text-xs font-semibold hover:border-white/20"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Все разделы</span>
        </button>

        {section === 'analytics' && <AnalyticsView diary={diary} />}
        {section === 'meals' && <MealsView diary={diary} onUpdateLimit={onUpdateMealLimit} />}
        {section === 'attendance' && <AttendanceView diary={diary} />}
        {section === 'ranking' && (
          <RankingView
            diary={diary}
            anonymize={theme.anonymizeRanking}
            onToggleAnonymize={() => onUpdateTheme({ anonymizeRanking: !theme.anonymizeRanking })}
          />
        )}
        {section === 'portfolio' && <PortfolioView diary={diary} />}
        {section === 'calendar' && <CalendarView diary={diary} />}
        {section === 'notifications' && (
          <NotificationsView diary={diary} onMarkAllRead={onMarkAllRead} />
        )}
        {section === 'appearance' && (
          <AppearanceView theme={theme} onUpdateTheme={onUpdateTheme} />
        )}
      </div>
    );
  }

  const unread = diary.notifications.filter((n) => n.unread).length;

  const menuItems: Array<{
    id: HubSection;
    title: string;
    subtitle: string;
    icon: React.FC<{ className?: string }>;
    badge?: string;
  }> = [
    {
      id: 'analytics',
      title: 'Аналитика успеваемости',
      subtitle: 'График динамики GPA и распределение оценок',
      icon: BarChart3,
    },
    {
      id: 'meals',
      title: 'Карта школьника и питание ЕКП',
      subtitle:
        diary.meals.balance !== null
          ? `Баланс ${diary.meals.balance.toFixed(2).replace('.', ',')} ₽ · Лимит ${diary.meals.dailyLimit} ₽`
          : 'Данные питания ЕКП',
      icon: Utensils,
    },
    {
      id: 'attendance',
      title: 'Посещаемость СКУД и справки',
      subtitle: `Последний вход: ${diary.attendance.logs[0]?.entry || '—'}`,
      icon: DoorOpen,
    },
    {
      id: 'ranking',
      title: 'Рейтинг в 10 «А» классе',
      subtitle: 'Позиция среди 26 учеников по предметам',
      icon: Award,
      badge: '2 место',
    },
    {
      id: 'portfolio',
      title: 'Портфолио и олимпиады СПб',
      subtitle: `${diary.portfolio.length} достижений (ВсОШ, ИТМО, хакатоны)`,
      icon: Trophy,
    },
    {
      id: 'calendar',
      title: 'Учебный календарь и звонки',
      subtitle: `До каникул ${diary.calendar.daysUntilHoliday} дн. · 7 уроков`,
      icon: Calendar,
    },
    {
      id: 'notifications',
      title: 'События и уведомления',
      subtitle: 'Оценки, замены кабинетов и списания',
      icon: Bell,
      badge: unread > 0 ? `${unread} новых` : undefined,
    },
    {
      id: 'appearance',
      title: 'Внешний вид Expressive',
      subtitle: 'Цвета Monet, обои, прозрачность и стиль дока',
      icon: Palette,
    },
  ];

  return (
    <div className="space-y-4 animate-expressive">
      <div className="px-1 space-y-2">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Сервисы школы</h1>
          <p className="text-xs mt-0.5" style={{ color: 'var(--m3-muted)' }}>
            {diary.student.fullName} · {diary.student.school}
          </p>
        </div>
        {diary.children && diary.children.length > 1 && (
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
            {diary.children.map((child) => {
              const active = child.id === diary.student.id;
              return (
                <button
                  key={child.id}
                  type="button"
                  onClick={() => onSelectChild(child.id)}
                  className={`px-3 py-1.5 rounded-full text-xs font-medium whitespace-nowrap transition-all ${
                    active ? 'm3-pill-active font-semibold' : 'm3-card opacity-80 hover:opacity-100'
                  }`}
                >
                  {child.fullName} ({child.className})
                </button>
              );
            })}
          </div>
        )}
      </div>

      <div className="m3-card rounded-[28px] divide-y divide-white/8 overflow-hidden">
        {menuItems.map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onChangeSection(item.id)}
              className="w-full p-4 flex items-center justify-between gap-3 text-left hover:bg-white/5 transition-colors"
            >
              <div className="flex items-center gap-3.5 min-w-0">
                <div
                  className="w-10 h-10 rounded-2xl flex items-center justify-center shrink-0"
                  style={{ backgroundColor: 'var(--m3-accent-container)', color: 'var(--m3-accent)' }}
                >
                  <Icon className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <div className="text-sm font-semibold truncate">{item.title}</div>
                  <div className="text-xs truncate mt-0.5" style={{ color: 'var(--m3-muted)' }}>
                    {item.subtitle}
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                {item.badge && (
                  <span
                    className="px-2 py-0.5 rounded-full text-[10px] font-bold"
                    style={{ backgroundColor: 'var(--m3-accent)', color: 'var(--m3-on-accent)' }}
                  >
                    {item.badge}
                  </span>
                )}
                <ChevronRight className="w-4 h-4 opacity-45" />
              </div>
            </button>
          );
        })}
      </div>

      {/* Privacy & Account Card */}
      <div className="m3-card rounded-[26px] p-4 space-y-3">
        <div className="flex items-center gap-2.5">
          <ShieldCheck className="w-4 h-4 text-emerald-400" />
          <div className="text-xs font-semibold">СПб Дневник Expressive · v1.0 PWA</div>
        </div>
        <div className="flex flex-wrap gap-1.5 text-[11px]">
          <span className="px-2.5 py-1 rounded-full bg-white/6">0 трекеров</span>
          <span className="px-2.5 py-1 rounded-full bg-white/6">Оффлайн-кэш</span>
          <span className="px-2.5 py-1 rounded-full bg-white/6">{diary.meta.sourceLabel}</span>
        </div>
        <button
          type="button"
          onClick={onLogout}
          className="w-full py-2.5 px-4 rounded-2xl bg-rose-500/15 border border-rose-500/30 text-rose-200 text-xs font-semibold flex items-center justify-center gap-2 hover:bg-rose-500/20"
        >
          <LogOut className="w-4 h-4" />
          <span>Сменить аккаунт / Выйти на экран входа</span>
        </button>
      </div>
    </div>
  );
};

/* ---------------- Sub-views ---------------- */

const AnalyticsView: React.FC<{ diary: DiaryData }> = ({ diary }) => {
  const counts = useMemo(() => {
    const c = { 5: 0, 4: 0, 3: 0, 2: 0 };
    for (const s of diary.subjects) {
      for (const g of getPeriodGrades(s, 'q2')) {
        c[g.value]++;
      }
    }
    return c;
  }, [diary.subjects]);

  const total = counts[5] + counts[4] + counts[3] + counts[2];

  const weeklyGpaPoints = useMemo(() => {
    if (!diary.subjects.length) return [];
    const maxLen = Math.max(...diary.subjects.map((s) => s.trend.length), 0);
    if (maxLen === 0) return [];
    return Array.from({ length: maxLen }, (_, i) => {
      const vals = diary.subjects
        .map((s) => s.trend[i])
        .filter((v): v is number => typeof v === 'number');
      if (!vals.length) return 0;
      return vals.reduce((a, b) => a + b, 0) / vals.length;
    }).filter((v) => v > 0);
  }, [diary.subjects]);

  const svgPoints = useMemo(() => {
    const min = 3.0;
    const max = 5.0;
    return weeklyGpaPoints
      .map((val, idx) => {
        const x = 16 + (idx / Math.max(1, weeklyGpaPoints.length - 1)) * 268;
        const clamped = Math.max(min, Math.min(max, val));
        const y = 85 - ((clamped - min) / (max - min)) * 65;
        return `${x.toFixed(1)},${y.toFixed(1)}`;
      })
      .join(' ');
  }, [weeklyGpaPoints]);

  const sortedSubjects = useMemo(() => {
    return diary.subjects
      .map((s) => ({ s, avg: calcAverage(getPeriodGrades(s, 'q2'), true) || 0 }))
      .sort((a, b) => b.avg - a.avg);
  }, [diary.subjects]);

  return (
    <div className="space-y-4">
      <h2 className="text-xl font-bold px-1">Аналитика успеваемости</h2>

      {/* GPA Trend Chart */}
      <div className="m3-card rounded-[26px] p-4 space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-sm font-bold">Динамика среднего балла (2 четв.)</span>
          <span className="text-xs font-semibold text-emerald-400">
            {weeklyGpaPoints[weeklyGpaPoints.length - 1]?.toFixed(2)}
          </span>
        </div>
        <svg viewBox="0 0 300 105" className="w-full h-32">
          <line x1="16" y1="20" x2="284" y2="20" stroke="rgba(255,255,255,0.08)" strokeDasharray="3 3" />
          <line x1="16" y1="52" x2="284" y2="52" stroke="rgba(255,255,255,0.08)" strokeDasharray="3 3" />
          <line x1="16" y1="85" x2="284" y2="85" stroke="rgba(255,255,255,0.08)" strokeDasharray="3 3" />
          <polyline
            fill="none"
            stroke="var(--m3-accent)"
            strokeWidth="3.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            points={svgPoints}
          />
          {weeklyGpaPoints.map((val, idx) => {
            const x = 16 + (idx / Math.max(1, weeklyGpaPoints.length - 1)) * 268;
            const clamped = Math.max(3.0, Math.min(5.0, val));
            const y = 85 - ((clamped - 3.0) / 2.0) * 65;
            return (
              <g key={idx}>
                <circle cx={x} cy={y} r="4.5" fill="var(--m3-accent)" />
                <text x={x} y={100} textAnchor="middle" fontSize="9" fill="var(--m3-muted)">
                  Н{idx + 1}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      {/* Grade distribution */}
      <div className="m3-card rounded-[26px] p-4 space-y-3">
        <div className="text-sm font-bold">Распределение оценок ({total} шт.)</div>
        <div className="grid grid-cols-4 gap-2">
          {([
            [5, 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30'],
            [4, 'bg-sky-500/20 text-sky-300 border-sky-500/30'],
            [3, 'bg-amber-500/20 text-amber-300 border-amber-500/30'],
            [2, 'bg-rose-500/20 text-rose-300 border-rose-500/30'],
          ] as const).map(([mark, cls]) => (
            <div key={mark} className={`rounded-2xl border p-3 text-center ${cls}`}>
              <div className="text-xl font-extrabold tabular-nums">{counts[mark]}</div>
              <div className="text-[11px] opacity-80">оц. «{mark}»</div>
            </div>
          ))}
        </div>
      </div>

      {/* Strongest & Attention subjects */}
      <div className="m3-card rounded-[26px] p-4 space-y-2.5">
        <div className="text-sm font-bold">Профиль по предметам</div>
        {sortedSubjects.map(({ s, avg }) => (
          <div key={s.id} className="space-y-1">
            <div className="flex justify-between text-xs">
              <span className="truncate pr-2">{s.shortName}</span>
              <span className="font-bold tabular-nums">{avg.toFixed(2)}</span>
            </div>
            <div className="h-2 rounded-full bg-black/30 overflow-hidden">
              <div
                className="h-full rounded-full"
                style={{
                  width: `${Math.min(100, (avg / 5) * 100)}%`,
                  backgroundColor: avg >= 4.6 ? '#34d399' : avg >= 3.6 ? '#38bdf8' : '#fb7185',
                }}
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

const MealsView: React.FC<{ diary: DiaryData; onUpdateLimit: (limit: number) => void }> = ({
  diary,
  onUpdateLimit,
}) => {
  const [limitInput, setLimitInput] = useState(diary.meals.dailyLimit);

  return (
    <div className="space-y-4">
      <h2 className="text-xl font-bold px-1">Питание и карта школьника</h2>

      <div
        className="rounded-[28px] p-5 space-y-4 border border-white/15 shadow-xl"
        style={{
          background: 'linear-gradient(135deg, var(--m3-accent-container) 0%, #17131D 100%)',
        }}
      >
        <div className="flex items-center justify-between">
          <div>
            <div className="text-xs font-medium opacity-80">{diary.meals.cardName}</div>
            <div className="text-3xl font-extrabold tabular-nums mt-1">
              {diary.meals.balance !== null
                ? `${diary.meals.balance.toFixed(2).replace('.', ',')} ₽`
                : 'Нет данных'}
            </div>
          </div>
          <CreditCard className="w-7 h-7" style={{ color: 'var(--m3-accent)' }} />
        </div>

        <div className="flex items-center justify-between text-xs opacity-80">
          <span>Лицевой счёт: {diary.meals.accountNumber}</span>
          <span>Лимит: {diary.meals.dailyLimit} ₽/день</span>
        </div>

        <div className="pt-2 border-t border-white/10 space-y-2">
          <div className="flex justify-between text-xs">
            <span>Дневной лимит буфета</span>
            <span className="font-bold tabular-nums">{limitInput} ₽</span>
          </div>
          <div className="flex items-center gap-2">
            <input
              type="range"
              min={100}
              max={1000}
              step={50}
              value={limitInput}
              onChange={(e) => setLimitInput(Number(e.target.value))}
              className="flex-1 accent-pink-300"
            />
            <button
              type="button"
              onClick={() => onUpdateLimit(limitInput)}
              className="px-3 py-1.5 rounded-xl m3-pill-active text-xs font-semibold"
            >
              Сохранить
            </button>
          </div>
        </div>
      </div>

      <div className="m3-card rounded-[24px] p-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Utensils className="w-5 h-5" style={{ color: 'var(--m3-accent)' }} />
          <div>
            <div className="text-sm font-semibold">Горячее школьное питание</div>
            <div className="text-xs" style={{ color: 'var(--m3-muted)' }}>
              {diary.meals.hotMealTitle}
            </div>
          </div>
        </div>
        <span className="px-2.5 py-1 rounded-full text-[11px] font-semibold bg-emerald-500/20 text-emerald-300">
          Активно
        </span>
      </div>

      <div className="m3-card rounded-[26px] p-4 space-y-3">
        <div className="text-sm font-bold">История питания и покупок</div>
        <div className="divide-y divide-white/8">
          {diary.meals.transactions.length === 0 && (
            <div className="py-4 text-xs" style={{ color: 'var(--m3-muted)' }}>
              Операции по карте питания не переданы порталом
            </div>
          )}
          {diary.meals.transactions.map((tx) => (
            <div key={tx.id} className="py-3 flex items-center justify-between gap-2">
              <div>
                <div className="text-xs font-semibold">{tx.title}</div>
                <div className="text-[11px]" style={{ color: 'var(--m3-muted)' }}>
                  {tx.date}
                </div>
              </div>
              <div
                className={`text-sm font-bold tabular-nums ${
                  tx.amount > 0 ? 'text-emerald-400' : ''
                }`}
              >
                {tx.amount > 0 ? '+' : ''}
                {tx.amount.toFixed(2).replace('.', ',')} ₽
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

const AttendanceView: React.FC<{ diary: DiaryData }> = ({ diary }) => (
  <div className="space-y-4">
    <h2 className="text-xl font-bold px-1">Посещаемость (СКУД) и справки</h2>

    <div className="m3-card rounded-[26px] p-4 space-y-2.5">
      <div className="text-sm font-bold">Медицинские справки</div>
      {diary.attendance.certificates.length === 0 && (
        <div className="text-xs" style={{ color: 'var(--m3-muted)' }}>
          Справки отсутствуют
        </div>
      )}
      {diary.attendance.certificates.map((cert) => (
        <div key={cert.id} className="rounded-2xl p-3.5 bg-black/25 space-y-1">
          <div className="flex items-center justify-between">
            <span className="text-sm font-bold">Справка № {cert.number}</span>
            <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-500/20 text-emerald-300">
              {cert.status}
            </span>
          </div>
          <div className="text-xs" style={{ color: 'var(--m3-muted)' }}>
            Период: {cert.period} · {cert.clinic}
          </div>
          <div className="text-xs" style={{ color: 'var(--m3-accent)' }}>
            {cert.note}
          </div>
        </div>
      ))}
    </div>

    <div className="m3-card rounded-[26px] p-4 space-y-2.5">
      <div className="text-sm font-bold">Хроника турникетов по дням</div>
      {diary.attendance.logs.length === 0 && (
        <div className="text-xs" style={{ color: 'var(--m3-muted)' }}>
          Нет отметок турникетов СКУД
        </div>
      )}
      <div className="space-y-2.5">
        {diary.attendance.logs.map((log) => (
          <div key={log.date} className="rounded-2xl p-3.5 bg-black/25 space-y-2">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="text-sm font-bold">{log.date}</span>
                <span
                  className="text-[11px] px-2 py-0.5 rounded-full"
                  style={{ backgroundColor: 'var(--m3-accent-container)', color: 'var(--m3-accent)' }}
                >
                  {log.weekday}
                </span>
              </div>
              <span
                className={`text-[11px] font-medium ${
                  log.status === 'Вовремя' ? 'text-emerald-400' : 'text-amber-300'
                }`}
              >
                {log.status}
              </span>
            </div>
            <div className="grid grid-cols-3 gap-2 text-center bg-black/25 rounded-xl p-2">
              <div>
                <div className="text-[10px]" style={{ color: 'var(--m3-muted)' }}>Вход</div>
                <div className="text-xs font-bold tabular-nums">{log.entry}</div>
              </div>
              <div>
                <div className="text-[10px]" style={{ color: 'var(--m3-muted)' }}>В школе</div>
                <div className="text-xs font-bold tabular-nums">{log.duration}</div>
              </div>
              <div>
                <div className="text-[10px]" style={{ color: 'var(--m3-muted)' }}>Выход</div>
                <div className="text-xs font-bold tabular-nums">{log.exit}</div>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  </div>
);

const RankingView: React.FC<{
  diary: DiaryData;
  anonymize: boolean;
  onToggleAnonymize: () => void;
}> = ({ diary, anonymize, onToggleAnonymize }) => {
  const [period, setPeriod] = useState('За год');
  const [subjectFilter, setSubjectFilter] = useState('all');

  const sorted = useMemo(() => {
    const mult = period === 'За месяц' ? 0.99 : period === 'За четверть' ? 1.0 : 1.0;
    return [...diary.ranking.students]
      .map((st) => {
        const score =
          subjectFilter === 'all'
            ? st.overall * mult
            : (st.bySubject[subjectFilter] ?? st.overall);
        return { ...st, score };
      })
      .sort((a, b) => b.score - a.score);
  }, [diary.ranking.students, period, subjectFilter]);

  const myIndex = sorted.findIndex((s) => s.isMe) + 1;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between px-1">
        <h2 className="text-xl font-bold">Рейтинг класса</h2>
        <button
          type="button"
          onClick={onToggleAnonymize}
          className="px-3 py-1.5 rounded-full m3-card text-xs font-medium flex items-center gap-1.5"
        >
          {anonymize ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
          <span>{anonymize ? 'Имена скрыты' : 'Имена раскрыты'}</span>
        </button>
      </div>

      <div className="m3-card rounded-[26px] p-4 flex items-center justify-between">
        <div>
          <div className="text-xs" style={{ color: 'var(--m3-muted)' }}>
            Рейтинг учащихся · {period}
          </div>
          <div className="text-2xl font-extrabold mt-0.5">
            {myIndex > 0 ? `${myIndex} место в классе` : 'Нет данных от портала'}
          </div>
          <div className="text-xs mt-1" style={{ color: 'var(--m3-muted)' }}>
            {diary.ranking.totalStudents > 0
              ? `Всего в рейтинге: ${diary.ranking.totalStudents} учеников`
              : 'Портал не передаёт рейтинг для вашей школы'}
          </div>
        </div>
        <div
          className="w-12 h-12 rounded-2xl flex items-center justify-center"
          style={{ backgroundColor: 'var(--m3-accent-container)', color: 'var(--m3-accent)' }}
        >
          <Award className="w-6 h-6" />
        </div>
      </div>

      <div className="grid grid-cols-3 gap-1.5 p-1 m3-card rounded-2xl">
        {diary.ranking.periods.map((p) => (
          <button
            key={p}
            type="button"
            onClick={() => setPeriod(p)}
            className={`py-2 rounded-xl text-xs font-medium transition-all ${
              period === p ? 'm3-pill-active font-semibold' : 'opacity-70'
            }`}
          >
            {p}
          </button>
        ))}
      </div>

      <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
        {[
          ['all', 'Все предметы'],
          ['alg', 'Алгебра'],
          ['inf', 'Информатика'],
          ['phys', 'Физика'],
          ['chem', 'Химия'],
        ].map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setSubjectFilter(id)}
            className={`px-3 py-1.5 rounded-full text-xs font-medium whitespace-nowrap ${
              subjectFilter === id ? 'm3-pill-active font-semibold' : 'm3-card opacity-80'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="m3-card rounded-[26px] divide-y divide-white/8 overflow-hidden">
        {sorted.map((st, idx) => (
          <div
            key={st.id}
            className={`p-3.5 flex items-center justify-between ${
              st.isMe ? 'm3-container-tint' : ''
            }`}
          >
            <div className="flex items-center gap-3">
              <span className="w-6 text-center text-sm font-bold tabular-nums opacity-75">
                {idx + 1}
              </span>
              <div
                className="w-9 h-9 rounded-full flex items-center justify-center text-xs font-bold"
                style={{
                  backgroundColor: st.isMe ? 'var(--m3-accent)' : 'rgba(255,255,255,0.08)',
                  color: st.isMe ? 'var(--m3-on-accent)' : 'inherit',
                }}
              >
                {anonymize && !st.isMe ? `${idx + 1}` : st.initials}
              </div>
              <div>
                <div className="text-sm font-semibold">
                  {anonymize && !st.isMe ? `Ученик № ${idx + 1}` : st.name}
                  {st.isMe && ' (Вы)'}
                </div>
                {st.isMe && (
                  <div className="text-[11px] font-medium" style={{ color: 'var(--m3-accent)' }}>
                    Лидерство в параллели
                  </div>
                )}
              </div>
            </div>
            <div className="px-3 py-1 rounded-xl bg-black/25 text-sm font-bold tabular-nums">
              {st.score.toFixed(2)}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

const PortfolioView: React.FC<{ diary: DiaryData }> = ({ diary }) => {
  const [cat, setCat] = useState<'Все' | 'Наука' | 'Спорт' | 'Культура'>('Все');
  const items = diary.portfolio.filter((p) => cat === 'Все' || p.category === cat);

  return (
    <div className="space-y-4">
      <h2 className="text-xl font-bold px-1">Портфолио и олимпиады</h2>
      <div className="flex items-center gap-1.5">
        {(['Все', 'Наука', 'Спорт', 'Культура'] as const).map((c) => (
          <button
            key={c}
            type="button"
            onClick={() => setCat(c)}
            className={`px-3.5 py-2 rounded-full text-xs font-medium ${
              cat === c ? 'm3-pill-active font-semibold' : 'm3-card opacity-80'
            }`}
          >
            {c}
          </button>
        ))}
      </div>

      <div className="space-y-2.5">
        {items.map((item) => (
          <div key={item.id} className="m3-card rounded-[24px] p-4 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span
                className="text-[11px] px-2.5 py-0.5 rounded-full font-semibold"
                style={{ backgroundColor: 'var(--m3-accent-container)', color: 'var(--m3-accent)' }}
              >
                {item.category}
              </span>
              <span className="text-[11px] px-2.5 py-0.5 rounded-full bg-white/8">
                {item.level}
              </span>
            </div>
            <div className="text-sm font-bold">{item.title}</div>
            <div className="text-xs" style={{ color: 'var(--m3-muted)' }}>
              {item.organizer}
            </div>
            <div className="flex items-center justify-between pt-1 text-xs">
              <span className="font-semibold text-emerald-400">{item.result}</span>
              <span style={{ color: 'var(--m3-muted)' }}>{item.date}</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

const CalendarView: React.FC<{ diary: DiaryData }> = ({ diary }) => (
  <div className="space-y-4">
    <h2 className="text-xl font-bold px-1">Учебный календарь и звонки</h2>

    <div className="m3-card rounded-[26px] p-4 flex items-center justify-between">
      <div>
        <div className="text-xs" style={{ color: 'var(--m3-muted)' }}>
          {diary.calendar.nextHolidayName}
        </div>
        <div className="text-xl font-bold mt-0.5">Через {diary.calendar.daysUntilHoliday} дня</div>
        <div className="text-xs mt-1" style={{ color: 'var(--m3-accent)' }}>
          Начало: {diary.calendar.nextHolidayStart}
        </div>
      </div>
      <Sparkles className="w-7 h-7" style={{ color: 'var(--m3-accent)' }} />
    </div>

    <div className="m3-card rounded-[26px] p-4 space-y-2.5">
      <div className="text-sm font-bold">Четверти {diary.calendar.academicYear}</div>
      {diary.calendar.quarters.map((q) => (
        <div key={q.name} className="flex items-center justify-between py-2 border-b border-white/8 last:border-none">
          <div>
            <div className="text-xs font-semibold">{q.name}</div>
            <div className="text-[11px]" style={{ color: 'var(--m3-muted)' }}>{q.dates}</div>
          </div>
          <span
            className="text-[11px] px-2.5 py-0.5 rounded-full font-medium"
            style={{
              backgroundColor: q.status === 'Идёт сейчас' ? 'var(--m3-accent)' : 'rgba(255,255,255,0.08)',
              color: q.status === 'Идёт сейчас' ? 'var(--m3-on-accent)' : 'inherit',
            }}
          >
            {q.status}
          </span>
        </div>
      ))}
    </div>

    <div className="m3-card rounded-[26px] p-4 space-y-2">
      <div className="text-sm font-bold">Расписание звонков</div>
      {diary.calendar.bells.length === 0 && (
        <div className="text-xs" style={{ color: 'var(--m3-muted)' }}>
          Звонки появятся после загрузки уроков с портала
        </div>
      )}
      <div className="space-y-1.5">
        {diary.calendar.bells.map((b) => (
          <div key={b.num} className="flex items-center justify-between text-xs py-1.5 px-3 rounded-xl bg-black/20">
            <span className="font-bold">{b.num} урок</span>
            <span className="tabular-nums">{b.time}</span>
            <span style={{ color: 'var(--m3-muted)' }}>
              {b.breakMin > 0 ? `перемена ${b.breakMin} м` : 'конец дня'}
            </span>
          </div>
        ))}
      </div>
    </div>
  </div>
);

const NotificationsView: React.FC<{ diary: DiaryData; onMarkAllRead: () => void }> = ({
  diary,
  onMarkAllRead,
}) => (
  <div className="space-y-4">
    <div className="flex items-center justify-between px-1">
      <h2 className="text-xl font-bold">События и уведомления</h2>
      <button
        type="button"
        onClick={onMarkAllRead}
        className="px-3 py-1.5 rounded-full m3-card text-xs font-medium flex items-center gap-1.5"
      >
        <CheckCheck className="w-3.5 h-3.5" style={{ color: 'var(--m3-accent)' }} />
        <span>Прочитать все</span>
      </button>
    </div>

    <div className="space-y-2.5">
      {diary.notifications.map((n) => (
        <div
          key={n.id}
          className={`rounded-[24px] p-4 border ${
            n.unread ? 'm3-container-tint border-white/15' : 'm3-card border-white/8 opacity-80'
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-sm font-bold">{n.title}</span>
            {n.unread && (
              <span
                className="w-2 h-2 rounded-full shrink-0"
                style={{ backgroundColor: 'var(--m3-accent)' }}
              />
            )}
          </div>
          <p className="text-xs mt-1 leading-relaxed" style={{ color: 'var(--m3-muted)' }}>
            {n.body}
          </p>
          <div className="text-[11px] mt-2 opacity-60">{n.time}</div>
        </div>
      ))}
    </div>
  </div>
);

const AppearanceView: React.FC<{
  theme: ThemeSettings;
  onUpdateTheme: (patch: Partial<ThemeSettings>) => void;
}> = ({ theme, onUpdateTheme }) => {
  const handleWallpaperUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onUpdateTheme({ customWallpaperDataUrl: reader.result });
      }
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className="space-y-4">
      <h2 className="text-xl font-bold px-1">Внешний вид Expressive</h2>

      {/* Mode */}
      <div className="m3-card rounded-[26px] p-4 space-y-2.5">
        <div className="text-sm font-bold">Тема интерфейса</div>
        <div className="grid grid-cols-2 gap-1.5 p-1 rounded-2xl bg-black/25">
          <button
            type="button"
            onClick={() => onUpdateTheme({ mode: 'dark' })}
            className={`py-2.5 rounded-xl text-xs font-semibold ${
              theme.mode === 'dark' ? 'm3-pill-active' : 'opacity-75'
            }`}
          >
            Тёмная (AMOLED)
          </button>
          <button
            type="button"
            onClick={() => onUpdateTheme({ mode: 'light' })}
            className={`py-2.5 rounded-xl text-xs font-semibold ${
              theme.mode === 'light' ? 'm3-pill-active' : 'opacity-75'
            }`}
          >
            Светлая
          </button>
        </div>
      </div>

      {/* Accent Colors */}
      <div className="m3-card rounded-[26px] p-4 space-y-3">
        <div>
          <div className="text-sm font-bold">Акцентный цвет</div>
          <div className="text-xs" style={{ color: 'var(--m3-muted)' }}>
            Динамическая палитра Monet
          </div>
        </div>
        <div className="grid grid-cols-2 gap-2">
          {(Object.keys(ACCENT_PALETTES) as AccentKey[]).map((key) => {
            const p = ACCENT_PALETTES[key];
            const active = theme.accent === key;
            return (
              <button
                key={key}
                type="button"
                onClick={() => onUpdateTheme({ accent: key })}
                className={`p-2.5 rounded-2xl border flex items-center gap-2 transition-all ${
                  active ? 'border-white/40 bg-white/10' : 'border-white/5 bg-black/20'
                }`}
              >
                <span
                  className="w-5 h-5 rounded-full shrink-0"
                  style={{ backgroundColor: p.primary }}
                />
                <span className="text-xs font-medium truncate">{p.name}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Dock Style & Side Button */}
      <div className="m3-card rounded-[26px] p-4 space-y-3">
        <div className="text-sm font-bold">Стиль нижней панели</div>
        <div className="grid grid-cols-2 gap-2">
          {([
            ['segments', 'Сегменты'],
            ['capsule', 'Капсула'],
          ] as Array<[DockStyle, string]>).map(([style, label]) => (
            <button
              key={style}
              type="button"
              onClick={() => onUpdateTheme({ dockStyle: style })}
              className={`py-2.5 rounded-2xl text-xs font-semibold border ${
                theme.dockStyle === style ? 'm3-pill-active border-transparent' : 'bg-black/20 border-white/10'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="text-xs pt-1" style={{ color: 'var(--m3-muted)' }}>
          Боковая кнопка у капсулы
        </div>
        <div className="grid grid-cols-4 gap-1.5">
          {([
            ['settings', 'Настройки'],
            ['search', 'Поиск'],
            ['menu', 'Меню'],
            ['hidden', 'Скрыть'],
          ] as Array<[SideButtonMode, string]>).map(([mode, label]) => (
            <button
              key={mode}
              type="button"
              onClick={() => onUpdateTheme({ sideButton: mode })}
              className={`py-2 rounded-xl text-[11px] font-medium ${
                theme.sideButton === mode ? 'm3-pill-active font-semibold' : 'bg-black/25 opacity-75'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Wallpaper & Translucency */}
      <div className="m3-card rounded-[26px] p-4 space-y-3.5">
        <div className="text-sm font-bold">Обои и прозрачность</div>

        <div className="grid grid-cols-2 gap-2">
          {(Object.keys(WALLPAPERS) as WallpaperKey[]).map((key) => (
            <button
              key={key}
              type="button"
              onClick={() => onUpdateTheme({ wallpaper: key, customWallpaperDataUrl: undefined })}
              className={`py-2 px-3 rounded-xl text-xs font-medium border ${
                theme.wallpaper === key && !theme.customWallpaperDataUrl
                  ? 'm3-pill-active border-transparent font-semibold'
                  : 'bg-black/20 border-white/10'
              }`}
            >
              {WALLPAPERS[key].name}
            </button>
          ))}
        </div>

        <label className="w-full py-2.5 px-3 rounded-2xl bg-black/25 border border-white/10 text-xs font-medium flex items-center justify-center gap-2 cursor-pointer hover:bg-black/35">
          <Upload className="w-4 h-4" style={{ color: 'var(--m3-accent)' }} />
          <span>Загрузить свои обои с устройства</span>
          <input type="file" accept="image/*" onChange={handleWallpaperUpload} className="hidden" />
        </label>

        <div className="space-y-1.5">
          <div className="flex justify-between text-xs">
            <span>Затемнение фона</span>
            <span className="tabular-nums font-semibold">{theme.bgDim}%</span>
          </div>
          <input
            type="range"
            min={0}
            max={80}
            value={theme.bgDim}
            onChange={(e) => onUpdateTheme({ bgDim: Number(e.target.value) })}
            className="w-full accent-pink-300"
          />
        </div>

        <div className="space-y-1.5">
          <div className="flex justify-between text-xs">
            <span>Размытие фона</span>
            <span className="tabular-nums font-semibold">{theme.bgBlur} px</span>
          </div>
          <input
            type="range"
            min={0}
            max={24}
            value={theme.bgBlur}
            onChange={(e) => onUpdateTheme({ bgBlur: Number(e.target.value) })}
            className="w-full accent-pink-300"
          />
        </div>

        <div className="space-y-1.5">
          <div className="flex justify-between text-xs">
            <span>Непрозрачность карточек</span>
            <span className="tabular-nums font-semibold">{theme.cardOpacity}%</span>
          </div>
          <input
            type="range"
            min={55}
            max={100}
            value={theme.cardOpacity}
            onChange={(e) => onUpdateTheme({ cardOpacity: Number(e.target.value) })}
            className="w-full accent-pink-300"
          />
        </div>
      </div>
    </div>
  );
};
