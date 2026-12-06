import React, { useMemo, useState } from 'react';
import {
  Bell,
  TrendingUp,
  Utensils,
  AlertTriangle,
  CheckCircle2,
  Circle,
  ChevronRight,
  Clock,
  BarChart3,
  Award,
  DoorOpen,
  Palette,
  WifiOff,
  Sparkles,
} from 'lucide-react';
import type { DiaryData, HubSection, MainTab } from '../types';
import { calcAverage, getPeriodGrades } from '../utils/grades';

interface HomeScreenProps {
  diary: DiaryData;
  isOffline: boolean;
  onNavigateTab: (tab: MainTab) => void;
  onNavigateHub: (section: HubSection) => void;
  onToggleHomework: (id: string) => void;
  onSelectSubject: (subjectId: string) => void;
  onSelectChild: (childId: string) => void;
}

const DAY_NAMES = ['Вс', 'Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб'] as const;

export const HomeScreen: React.FC<HomeScreenProps> = ({
  diary,
  isOffline,
  onNavigateTab,
  onNavigateHub,
  onToggleHomework,
  onSelectSubject,
  onSelectChild,
}) => {
  const now = new Date();
  const isSunday = now.getDay() === 0;
  const [scheduleDayMode, setScheduleDayMode] = useState<'today' | 'tomorrow'>(
    isSunday ? 'tomorrow' : 'today'
  );

  const overallGpa = useMemo(() => {
    const avgs = diary.subjects
      .map((s) => calcAverage(getPeriodGrades(s, 'q2'), true))
      .filter((v): v is number => v !== null);
    if (!avgs.length) return 0;
    return avgs.reduce((a, b) => a + b, 0) / avgs.length;
  }, [diary.subjects]);

  const fixableGrades = useMemo(() => {
    const list: Array<{ subjectId: string; subjectName: string; weight: number }> = [];
    for (const s of diary.subjects) {
      for (const g of getPeriodGrades(s, 'q2')) {
        if (g.fixable || g.value <= 2) {
          list.push({ subjectId: s.id, subjectName: s.name, weight: g.weight });
        }
      }
    }
    return list;
  }, [diary.subjects]);
  const fixableCount = fixableGrades.length;

  const unreadNotifications = diary.notifications.filter((n) => n.unread).length;
  const activeHomeworks = diary.homeworks.filter((h) => !h.completed);
  const tomorrowHomeworks = diary.homeworks.filter((h) => h.isTomorrow);
  const previewHomeworks = tomorrowHomeworks.slice(0, 4);

  const todayKey = DAY_NAMES[now.getDay()];
  const tomorrowDate = new Date(now);
  tomorrowDate.setDate(now.getDate() + 1);
  const tomorrowKey = DAY_NAMES[tomorrowDate.getDay()];
  const nowTime = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;

  const activeDayKey = scheduleDayMode === 'today' ? todayKey : tomorrowKey;
  const dayLessons = useMemo(() => {
    return diary.schedule[activeDayKey] || [];
  }, [diary.schedule, activeDayKey]);

  const subjectMap = useMemo(
    () => new Map(diary.subjects.map((s) => [s.id, s])),
    [diary.subjects]
  );

  return (
    <div className="space-y-4 animate-expressive">
      {/* Top Status Strip */}
      <div className="flex items-center justify-between px-1">
        <div className="inline-flex items-center gap-1.5 text-[11px] font-medium" style={{ color: 'var(--m3-muted)' }}>
          <span
            className={`w-2 h-2 rounded-full ${isOffline ? 'bg-amber-400' : 'bg-emerald-400'}`}
          />
          <span>{isOffline ? 'Оффлайн-кэш' : diary.meta.sourceLabel}</span>
          {isOffline && <WifiOff className="w-3 h-3 text-amber-400" />}
        </div>
        <button
          type="button"
          onClick={() => onNavigateHub('notifications')}
          className="relative inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full m3-card text-xs font-medium hover:border-white/20"
        >
          <Bell className="w-3.5 h-3.5" style={{ color: 'var(--m3-accent)' }} />
          <span>События</span>
          {unreadNotifications > 0 && (
            <span
              className="px-1.5 py-0.2 rounded-full text-[10px] font-bold"
              style={{ backgroundColor: 'var(--m3-accent)', color: 'var(--m3-on-accent)' }}
            >
              {unreadNotifications}
            </span>
          )}
        </button>
      </div>

      {/* Greeting Card */}
      <div
        className="m3-card rounded-[28px] p-4 space-y-3 shadow-lg"
        style={{
          background:
            'linear-gradient(135deg, var(--m3-accent-container) 0%, rgba(var(--m3-card-rgb), var(--m3-card-alpha)) 75%)',
        }}
      >
        <div className="flex items-center gap-3.5">
          <div
            className="w-14 h-14 rounded-[20px] flex items-center justify-center text-lg font-bold shrink-0 shadow-inner"
            style={{ backgroundColor: 'var(--m3-accent)', color: 'var(--m3-on-accent)' }}
          >
            {diary.student.initials}
          </div>
          <div className="min-w-0 flex-1">
            <h1 className="text-xl font-bold tracking-tight truncate">
              Привет, {diary.student.firstName}!
            </h1>
            <p className="text-xs mt-0.5 truncate" style={{ color: 'var(--m3-muted)' }}>
              {diary.student.className} · {diary.student.school}
            </p>
            <div className="flex items-center gap-2 mt-2">
              <span className="text-[10px] px-2 py-0.5 rounded-full bg-black/20 font-medium">
                {diary.calendar.currentQuarter}
              </span>
              <span className="text-[10px] px-2 py-0.5 rounded-full bg-black/20" style={{ color: 'var(--m3-accent)' }}>
                До каникул {diary.calendar.daysUntilHoliday} дн.
              </span>
            </div>
          </div>
        </div>

        {/* Multi-child switcher when parent has 2+ students */}
        {diary.children && diary.children.length > 1 && (
          <div className="pt-2.5 border-t border-white/10 flex items-center gap-1.5 overflow-x-auto">
            {diary.children.map((child) => {
              const active = child.id === diary.student.id;
              return (
                <button
                  key={child.id}
                  type="button"
                  onClick={() => onSelectChild(child.id)}
                  className={`px-3 py-1.5 rounded-full text-xs font-medium whitespace-nowrap transition-all ${
                    active ? 'm3-pill-active font-semibold shadow-sm' : 'bg-black/25 opacity-80 hover:opacity-100'
                  }`}
                >
                  {child.firstName} · {child.className}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Key Metrics Row: GPA + School Card */}
      <div className="grid grid-cols-2 gap-3">
        <button
          type="button"
          onClick={() => onNavigateTab('grades')}
          className="m3-card rounded-[24px] p-4 text-left transition-transform active:scale-[0.98] hover:border-white/20"
        >
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-xs font-medium" style={{ color: 'var(--m3-muted)' }}>
              Ср. балл
            </span>
            <TrendingUp className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="text-2xl font-bold tabular-nums text-emerald-400">
            {overallGpa > 0 ? overallGpa.toFixed(2) : '—'}
          </div>
          <div className="text-[11px] mt-1" style={{ color: 'var(--m3-muted)' }}>
            Честный взвешенный
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigateHub('meals')}
          className="m3-card rounded-[24px] p-4 text-left transition-transform active:scale-[0.98] hover:border-white/20"
        >
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-xs font-medium" style={{ color: 'var(--m3-muted)' }}>
              Карта ЕКП
            </span>
            <Utensils className="w-4 h-4" style={{ color: 'var(--m3-accent)' }} />
          </div>
          <div className="text-2xl font-bold tabular-nums">
            {diary.meals.balance !== null
              ? `${diary.meals.balance.toFixed(2).replace('.', ',')} ₽`
              : 'Нет данных'}
          </div>
          <div className="text-[11px] mt-1" style={{ color: 'var(--m3-muted)' }}>
            Лимит {diary.meals.dailyLimit} ₽/день
          </div>
        </button>
      </div>

      {/* Attention Alert Banner (if fixable grades exist) */}
      {fixableCount > 0 && (
        <button
          type="button"
          onClick={() => onSelectSubject(fixableGrades[0].subjectId)}
          className="w-full rounded-[22px] p-3.5 bg-amber-500/12 border border-amber-400/25 flex items-center justify-between text-left transition-transform active:scale-[0.99]"
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-amber-400/20 text-amber-300 flex items-center justify-center shrink-0">
              <AlertTriangle className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <div className="text-xs font-semibold text-amber-200">
                Можно исправить · {fixableGrades[0].subjectName}
              </div>
              <div className="text-[11px] text-amber-200/75 truncate">
                Оценок к исправлению: {fixableCount} · открыть калькулятор
              </div>
            </div>
          </div>
          <ChevronRight className="w-4 h-4 text-amber-300 shrink-0" />
        </button>
      )}

      {/* Today / Tomorrow Schedule Widget */}
      <div className="m3-card rounded-[28px] p-4 space-y-3">
        <div className="flex items-center justify-between">
          <button
            type="button"
            onClick={() => onNavigateTab('schedule')}
            className="text-base font-bold flex items-center gap-1.5 hover:opacity-80"
          >
            <span>Расписание</span>
            <ChevronRight className="w-4 h-4 opacity-50" />
          </button>
          <div className="flex items-center gap-1 p-1 rounded-full bg-black/25">
            <button
              type="button"
              onClick={() => setScheduleDayMode('today')}
              className={`px-3 py-1 rounded-full text-xs font-medium transition-all ${
                scheduleDayMode === 'today' ? 'm3-pill-active' : 'opacity-70'
              }`}
            >
              Сегодня
            </button>
            <button
              type="button"
              onClick={() => setScheduleDayMode('tomorrow')}
              className={`px-3 py-1 rounded-full text-xs font-medium transition-all ${
                scheduleDayMode === 'tomorrow' ? 'm3-pill-active' : 'opacity-70'
              }`}
            >
              Завтра
            </button>
          </div>
        </div>

        <div className="space-y-2">
          {dayLessons.length === 0 && (
            <div className="rounded-2xl p-4 bg-black/20 text-xs text-center" style={{ color: 'var(--m3-muted)' }}>
              {activeDayKey === 'Вс'
                ? 'Сегодня воскресенье — выходной день'
                : 'На этот день уроков не найдено'}
            </div>
          )}
          {dayLessons.slice(0, 4).map((lesson) => {
            const subj = subjectMap.get(lesson.subjectId);
            const isCurrent =
              scheduleDayMode === 'today' &&
              nowTime >= lesson.start &&
              nowTime <= lesson.end;
            const room = lesson.roomOverride || lesson.room;

            return (
              <button
                key={`${lesson.number}-${lesson.subjectId}`}
                type="button"
                onClick={() => onSelectSubject(lesson.subjectId)}
                className={`w-full rounded-2xl p-3 text-left transition-all border ${
                  isCurrent
                    ? 'm3-container-tint border-white/15 shadow-sm'
                    : 'bg-black/20 border-white/5 hover:border-white/15'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className={`w-6 h-6 rounded-full text-xs font-bold flex items-center justify-center shrink-0 tabular-nums ${
                        isCurrent ? 'm3-pill-active' : 'bg-white/10'
                      }`}
                    >
                      {lesson.number}
                    </span>
                    <span className="text-xs tabular-nums" style={{ color: 'var(--m3-muted)' }}>
                      {lesson.start} – {lesson.end} · {room}
                    </span>
                    {isCurrent && (
                      <span
                        className="px-2 py-0.5 rounded-full text-[10px] font-bold tracking-wide"
                        style={{ backgroundColor: 'var(--m3-accent)', color: 'var(--m3-on-accent)' }}
                      >
                        ИДЁТ СЕЙЧАС
                      </span>
                    )}
                  </div>
                  {lesson.grade && (
                    <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 shrink-0">
                      Оценка: {lesson.grade}
                    </span>
                  )}
                </div>
                <div className="mt-1.5 pl-8.5">
                  <div className="text-sm font-semibold truncate">
                    {lesson.subjectNameOverride || subj?.name || lesson.subjectId}
                  </div>
                  {lesson.isSubstitution && (
                    <div className="text-[11px] text-amber-300 mt-0.5">
                      {lesson.substitutionNote}
                    </div>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Upcoming Homework Widget */}
      <div className="m3-card rounded-[28px] p-4 space-y-3">
        <div className="flex items-center justify-between">
          <div className="text-base font-bold">Домашка на завтра</div>
          <button
            type="button"
            onClick={() => onNavigateTab('homework')}
            className="text-xs font-semibold px-2.5 py-1 rounded-full bg-white/5 hover:bg-white/10"
            style={{ color: 'var(--m3-accent)' }}
          >
            Все ({activeHomeworks.length})
          </button>
        </div>

        <div className="space-y-2">
          {previewHomeworks.length === 0 && (
            <div className="rounded-2xl p-4 bg-black/20 text-xs text-center" style={{ color: 'var(--m3-muted)' }}>
              На завтра домашних заданий нет
            </div>
          )}
          {previewHomeworks.map((hw) => (
            <div
              key={hw.id}
              className="rounded-2xl p-3 bg-black/20 border border-white/5 flex items-start gap-3"
            >
              <button
                type="button"
                onClick={() => onToggleHomework(hw.id)}
                className="mt-0.5 shrink-0 transition-transform active:scale-90"
                aria-label="Отметить выполнение"
              >
                {hw.completed ? (
                  <CheckCircle2 className="w-5 h-5 text-emerald-400" />
                ) : (
                  <Circle className="w-5 h-5 opacity-45 hover:opacity-80" />
                )}
              </button>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`text-xs font-semibold truncate ${
                      hw.completed ? 'line-through opacity-55' : ''
                    }`}
                  >
                    {hw.subject}
                  </span>
                  <span
                    className="text-[10px] px-2 py-0.5 rounded-full shrink-0 font-medium"
                    style={{
                      backgroundColor: hw.isTomorrow ? 'var(--m3-accent-container)' : 'rgba(255,255,255,0.06)',
                      color: hw.isTomorrow ? 'var(--m3-accent)' : 'var(--m3-muted)',
                    }}
                  >
                    {hw.isTomorrow ? 'Завтра' : hw.dueLabel}
                  </span>
                </div>
                <p
                  className={`text-xs mt-1 leading-relaxed ${
                    hw.completed ? 'line-through opacity-45' : ''
                  }`}
                  style={{ color: 'var(--m3-muted)' }}
                >
                  {hw.text}
                </p>
                {hw.hasTest && (
                  <div className="mt-1.5 inline-flex items-center gap-1 text-[10px] px-2 py-0.5 rounded-md bg-white/5">
                    <Sparkles className="w-3 h-3" style={{ color: 'var(--m3-accent)' }} />
                    <span>{hw.testTitle || 'Цифровой тест'}</span>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Expressive Quick Hub Tiles */}
      <div className="grid grid-cols-2 gap-2.5">
        <button
          type="button"
          onClick={() => onNavigateHub('analytics')}
          className="m3-card rounded-[22px] p-3.5 flex items-center gap-3 text-left hover:border-white/20"
        >
          <div
            className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
            style={{ backgroundColor: 'var(--m3-accent-container)', color: 'var(--m3-accent)' }}
          >
            <BarChart3 className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xs font-semibold">Аналитика</div>
            <div className="text-[11px]" style={{ color: 'var(--m3-muted)' }}>Тренды и итоги</div>
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigateHub('ranking')}
          className="m3-card rounded-[22px] p-3.5 flex items-center gap-3 text-left hover:border-white/20"
        >
          <div
            className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
            style={{ backgroundColor: 'var(--m3-accent-container)', color: 'var(--m3-accent)' }}
          >
            <Award className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xs font-semibold">
              {diary.ranking.students.length > 0 ? 'Рейтинг · 2 место' : 'Рейтинг класса'}
            </div>
            <div className="text-[11px]" style={{ color: 'var(--m3-muted)' }}>
              {diary.ranking.students.length > 0
                ? `В ${diary.student.className} классе`
                : 'Статистика класса'}
            </div>
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigateHub('attendance')}
          className="m3-card rounded-[22px] p-3.5 flex items-center gap-3 text-left hover:border-white/20"
        >
          <div
            className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
            style={{ backgroundColor: 'var(--m3-accent-container)', color: 'var(--m3-accent)' }}
          >
            <DoorOpen className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xs font-semibold">Турникеты</div>
            <div className="text-[11px]" style={{ color: 'var(--m3-muted)' }}>СКУД и справки</div>
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigateHub('appearance')}
          className="m3-card rounded-[22px] p-3.5 flex items-center gap-3 text-left hover:border-white/20"
        >
          <div
            className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
            style={{ backgroundColor: 'var(--m3-accent-container)', color: 'var(--m3-accent)' }}
          >
            <Palette className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xs font-semibold">Внешний вид</div>
            <div className="text-[11px]" style={{ color: 'var(--m3-muted)' }}>Обои и цвета</div>
          </div>
        </button>
      </div>

      {/* Bell Countdown Mini Footer */}
      <button
        type="button"
        onClick={() => onNavigateHub('calendar')}
        className="w-full m3-card rounded-2xl px-4 py-3 flex items-center justify-between text-xs"
      >
        <div className="flex items-center gap-2">
          <Clock className="w-4 h-4" style={{ color: 'var(--m3-accent)' }} />
          <span>Календарь четвертей и расписание звонков СПб</span>
        </div>
        <ChevronRight className="w-4 h-4 opacity-50" />
      </button>
    </div>
  );
};
