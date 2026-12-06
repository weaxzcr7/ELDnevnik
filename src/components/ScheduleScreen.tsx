import React, { useMemo, useState } from 'react';
import { Clock, BookOpen, User, MapPin, AlertCircle, Bell } from 'lucide-react';
import type { DiaryData } from '../types';
import { gradeBgClass } from '../utils/grades';

interface ScheduleScreenProps {
  diary: DiaryData;
  onSelectSubject: (subjectId: string) => void;
  onOpenCalendar: () => void;
}

const DAYS = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб'] as const;
const ALL_WEEKDAYS = ['Вс', 'Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб'] as const;

function getDefaultDay(): (typeof DAYS)[number] {
  const d = new Date().getDay();
  if (d === 0) return 'Пн';
  return ALL_WEEKDAYS[d] as (typeof DAYS)[number];
}

export const ScheduleScreen: React.FC<ScheduleScreenProps> = ({
  diary,
  onSelectSubject,
  onOpenCalendar,
}) => {
  const [selectedDay, setSelectedDay] = useState<(typeof DAYS)[number]>(() => getDefaultDay());
  const now = new Date();
  const todayKey = ALL_WEEKDAYS[now.getDay()];
  const nowTime = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;

  const subjectMap = useMemo(
    () => new Map(diary.subjects.map((s) => [s.id, s])),
    [diary.subjects]
  );

  const lessons = diary.schedule[selectedDay] || [];

  return (
    <div className="space-y-4 animate-expressive">
      <div className="flex items-center justify-between px-1">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Расписание</h1>
          <p className="text-xs mt-0.5" style={{ color: 'var(--m3-muted)' }}>
            {diary.student.className} · {lessons.length} уроков · Нажмите на урок для калькулятора
          </p>
        </div>
        <button
          type="button"
          onClick={onOpenCalendar}
          className="px-3 py-1.5 rounded-full m3-card text-xs font-medium flex items-center gap-1.5"
        >
          <Bell className="w-3.5 h-3.5" style={{ color: 'var(--m3-accent)' }} />
          <span>Звонки</span>
        </button>
      </div>

      {/* Day selector pill bar */}
      <div className="m3-card rounded-[24px] p-1.5 grid grid-cols-6 gap-1">
        {DAYS.map((day) => {
          const active = selectedDay === day;
          const count = (diary.schedule[day] || []).length;
          return (
            <button
              key={day}
              type="button"
              onClick={() => setSelectedDay(day)}
              className={`py-2.5 rounded-[18px] flex flex-col items-center justify-center transition-all ${
                active ? 'm3-pill-active font-bold shadow-sm' : 'opacity-75 hover:opacity-100'
              }`}
            >
              <span className="text-xs">{day}</span>
              <span className="text-[10px] opacity-75 mt-0.5">{count} ур.</span>
            </button>
          );
        })}
      </div>

      {/* Lessons list */}
      <div className="space-y-2.5">
        {lessons.map((lesson) => {
          const subj = subjectMap.get(lesson.subjectId);
          const isCurrent =
            selectedDay === todayKey &&
            nowTime >= lesson.start &&
            nowTime <= lesson.end;
          const room = lesson.roomOverride || lesson.room;

          return (
            <div
              key={`${selectedDay}-${lesson.number}`}
              onClick={() => onSelectSubject(lesson.subjectId)}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') onSelectSubject(lesson.subjectId);
              }}
              className={`rounded-[24px] p-4 transition-all cursor-pointer border ${
                isCurrent
                  ? 'm3-container-tint border-white/20 shadow-lg'
                  : 'm3-card hover:border-white/20'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <span
                    className={`w-7 h-7 rounded-full text-xs font-bold flex items-center justify-center tabular-nums ${
                      isCurrent ? 'm3-pill-active' : 'bg-white/10'
                    }`}
                  >
                    {lesson.number}
                  </span>
                  <div className="flex items-center gap-1.5 text-xs tabular-nums" style={{ color: 'var(--m3-muted)' }}>
                    <Clock className="w-3.5 h-3.5" />
                    <span>
                      {lesson.start} – {lesson.end}
                    </span>
                  </div>
                  <div className="flex items-center gap-1 text-xs font-medium">
                    <MapPin className="w-3.5 h-3.5" style={{ color: 'var(--m3-accent)' }} />
                    <span>{room}</span>
                  </div>
                </div>

                <div className="flex items-center gap-1.5">
                  {isCurrent && (
                    <span
                      className="px-2.5 py-0.5 rounded-full text-[10px] font-bold"
                      style={{ backgroundColor: 'var(--m3-accent)', color: 'var(--m3-on-accent)' }}
                    >
                      ИДЁТ СЕЙЧАС
                    </span>
                  )}
                  {lesson.grade && (
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-xs font-bold border ${gradeBgClass(
                        lesson.grade
                      )}`}
                    >
                      Оценка: {lesson.grade}
                    </span>
                  )}
                </div>
              </div>

              <div className="mt-2.5">
                <div className="text-base font-bold">
                  {lesson.subjectNameOverride || subj?.name || lesson.subjectId}
                </div>
                <div className="text-xs mt-1" style={{ color: 'var(--m3-muted)' }}>
                  {lesson.topic}
                </div>
              </div>

              {lesson.isSubstitution && (
                <div className="mt-2.5 flex items-center gap-1.5 text-xs text-amber-300 bg-amber-500/15 border border-amber-500/25 rounded-xl px-3 py-1.5">
                  <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                  <span>{lesson.substitutionNote}</span>
                </div>
              )}

              <div className="mt-3 pt-2.5 border-t border-white/8 flex flex-col gap-1.5">
                {subj && (
                  <div className="flex items-center gap-1.5 text-[11px]" style={{ color: 'var(--m3-muted)' }}>
                    <User className="w-3.5 h-3.5 opacity-70" />
                    <span>{subj.teacher}</span>
                  </div>
                )}
                {lesson.homework && (
                  <div className="flex items-start gap-1.5 text-xs">
                    <BookOpen className="w-3.5 h-3.5 mt-0.5 shrink-0" style={{ color: 'var(--m3-accent)' }} />
                    <span>
                      <span className="font-semibold">ДЗ: </span>
                      {lesson.homework}
                    </span>
                  </div>
                )}
              </div>
            </div>
          );
        })}

        {lessons.length === 0 && (
          <div className="m3-card rounded-[24px] p-8 text-center text-sm" style={{ color: 'var(--m3-muted)' }}>
            На этот день уроки не запланированы
          </div>
        )}
      </div>
    </div>
  );
};
