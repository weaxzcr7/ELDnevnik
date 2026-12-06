import React, { useMemo, useState } from 'react';
import { Search, X, BookOpen, GraduationCap, Trophy, ArrowRight } from 'lucide-react';
import type { DiaryData } from '../types';

interface GlobalSearchModalProps {
  open: boolean;
  onClose: () => void;
  diary: DiaryData;
  onSelectSubject: (subjectId: string) => void;
  onGoHomework: () => void;
  onGoPortfolio: () => void;
}

export const GlobalSearchModal: React.FC<GlobalSearchModalProps> = ({
  open,
  onClose,
  diary,
  onSelectSubject,
  onGoHomework,
  onGoPortfolio,
}) => {
  const [query, setQuery] = useState('');

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    const subjects = diary.subjects
      .filter(
        (s) =>
          !q ||
          s.name.toLowerCase().includes(q) ||
          s.teacher.toLowerCase().includes(q) ||
          s.room.toLowerCase().includes(q)
      )
      .slice(0, 5);

    const homeworks = diary.homeworks
      .filter(
        (h) =>
          !q ||
          h.subject.toLowerCase().includes(q) ||
          h.text.toLowerCase().includes(q)
      )
      .slice(0, 4);

    const portfolio = diary.portfolio
      .filter(
        (p) =>
          !q ||
          p.title.toLowerCase().includes(q) ||
          p.organizer.toLowerCase().includes(q)
      )
      .slice(0, 3);

    return { subjects, homeworks, portfolio };
  }, [diary, query]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/65 backdrop-blur-md flex flex-col max-w-md mx-auto animate-expressive">
      <div className="p-4 flex items-center gap-2.5 border-b border-white/10">
        <div className="flex-1 flex items-center gap-2.5 m3-card rounded-2xl px-3.5 py-2.5">
          <Search className="w-4 h-4 shrink-0" style={{ color: 'var(--m3-accent)' }} />
          <input
            autoFocus
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Предмет, учитель, кабинет, ДЗ..."
            className="w-full bg-transparent text-sm outline-none"
          />
          {query && (
            <button type="button" onClick={() => setQuery('')} className="opacity-60 hover:opacity-100">
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
        <button
          type="button"
          onClick={onClose}
          className="px-3 py-2.5 rounded-2xl m3-card text-xs font-medium"
        >
          Закрыть
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-5">
        {results.subjects.length > 0 && (
          <div>
            <div className="text-xs font-semibold uppercase tracking-wider mb-2" style={{ color: 'var(--m3-muted)' }}>
              Предметы и учителя
            </div>
            <div className="space-y-2">
              {results.subjects.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => {
                    onSelectSubject(s.id);
                    onClose();
                  }}
                  className="w-full m3-card rounded-2xl p-3 flex items-center justify-between text-left hover:border-white/20"
                >
                  <div className="flex items-center gap-3">
                    <div
                      className="w-9 h-9 rounded-xl flex items-center justify-center"
                      style={{ backgroundColor: 'var(--m3-accent-container)', color: 'var(--m3-accent)' }}
                    >
                      <GraduationCap className="w-4 h-4" />
                    </div>
                    <div>
                      <div className="text-sm font-medium">{s.name}</div>
                      <div className="text-xs" style={{ color: 'var(--m3-muted)' }}>
                        {s.teacher} · каб. {s.room}
                      </div>
                    </div>
                  </div>
                  <ArrowRight className="w-4 h-4 opacity-50" />
                </button>
              ))}
            </div>
          </div>
        )}

        {results.homeworks.length > 0 && (
          <div>
            <div className="text-xs font-semibold uppercase tracking-wider mb-2" style={{ color: 'var(--m3-muted)' }}>
              Домашние задания
            </div>
            <div className="space-y-2">
              {results.homeworks.map((h) => (
                <button
                  key={h.id}
                  type="button"
                  onClick={() => {
                    onGoHomework();
                    onClose();
                  }}
                  className="w-full m3-card rounded-2xl p-3 flex items-start gap-3 text-left"
                >
                  <BookOpen className="w-4 h-4 mt-0.5 shrink-0" style={{ color: 'var(--m3-accent)' }} />
                  <div className="min-w-0">
                    <div className="text-xs font-semibold">
                      {h.subject} · <span style={{ color: 'var(--m3-accent)' }}>{h.dueLabel}</span>
                    </div>
                    <div className="text-xs mt-0.5 line-clamp-2" style={{ color: 'var(--m3-muted)' }}>
                      {h.text}
                    </div>
                  </div>
                </button>
              ))}
            </div>
          </div>
        )}

        {results.portfolio.length > 0 && (
          <div>
            <div className="text-xs font-semibold uppercase tracking-wider mb-2" style={{ color: 'var(--m3-muted)' }}>
              Портфолио
            </div>
            <div className="space-y-2">
              {results.portfolio.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => {
                    onGoPortfolio();
                    onClose();
                  }}
                  className="w-full m3-card rounded-2xl p-3 flex items-start gap-3 text-left"
                >
                  <Trophy className="w-4 h-4 mt-0.5 shrink-0" style={{ color: 'var(--m3-accent)' }} />
                  <div>
                    <div className="text-xs font-semibold">{p.title}</div>
                    <div className="text-[11px] mt-0.5" style={{ color: 'var(--m3-muted)' }}>
                      {p.result} · {p.level}
                    </div>
                  </div>
                </button>
              ))}
            </div>
          </div>
        )}

        {results.subjects.length === 0 && results.homeworks.length === 0 && results.portfolio.length === 0 && (
          <div className="text-center py-12 text-sm" style={{ color: 'var(--m3-muted)' }}>
            Ничего не найдено по запросу «{query}»
          </div>
        )}
      </div>
    </div>
  );
};
