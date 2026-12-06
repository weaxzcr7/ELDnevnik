import React, { useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  CheckCircle2,
  Circle,
  Bot,
  Copy,
  Check,
  Sparkles,
  X,
  AlertTriangle,
} from 'lucide-react';
import type { DiaryData, HomeworkItem } from '../types';

interface HomeworkScreenProps {
  diary: DiaryData;
  onToggleHomework: (id: string) => void;
}

type HwFilter = 'all' | 'tomorrow' | 'active' | 'tests';

export const HomeworkScreen: React.FC<HomeworkScreenProps> = ({
  diary,
  onToggleHomework,
}) => {
  const [filter, setFilter] = useState<HwFilter>('all');
  const [aiModalItem, setAiModalItem] = useState<HomeworkItem | null>(null);
  const [copied, setCopied] = useState(false);

  const testCount = useMemo(
    () => diary.homeworks.filter((h) => h.hasTest && !h.completed).length,
    [diary.homeworks]
  );

  const filtered = useMemo(() => {
    return diary.homeworks.filter((h) => {
      if (filter === 'tomorrow') return h.isTomorrow;
      if (filter === 'active') return !h.completed;
      if (filter === 'tests') return h.hasTest;
      return true;
    });
  }, [diary.homeworks, filter]);

  const grouped = useMemo(() => {
    const map = new Map<string, HomeworkItem[]>();
    for (const item of filtered) {
      const list = map.get(item.dueLabel) || [];
      list.push(item);
      map.set(item.dueLabel, list);
    }
    return [...map.entries()];
  }, [filtered]);

  const buildAiExportText = (hw: HomeworkItem) => {
    const payload = {
      title: `${hw.subject} · ${hw.testTitle || 'Домашнее задание'}`,
      assignment: hw.text,
      tasks: hw.aiTasks,
    };
    return `${JSON.stringify(payload, null, 2)}\n\nРеши все задания из JSON выше. Укажи номер каждого задания, краткое объяснение и точный ответ.`;
  };

  const handleCopyAi = async (hw: HomeworkItem) => {
    const text = buildAiExportText(hw);
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore clipboard errors
    }
  };

  return (
    <div className="space-y-4 animate-expressive">
      <div className="flex items-center justify-between px-1">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Домашние задания</h1>
          <p className="text-xs mt-0.5" style={{ color: 'var(--m3-muted)' }}>
            Отмечайте выполненное и выгружайте сложные задания в ИИ
          </p>
        </div>
        <div
          className="px-3 py-1.5 rounded-full text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0"
          style={{ backgroundColor: 'var(--m3-accent-container)', color: 'var(--m3-accent)' }}
        >
          <Sparkles className="w-3.5 h-3.5 shrink-0" />
          <span>Тестов: {testCount}</span>
        </div>
      </div>

      {/* Filter pills */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
        {(
          [
            ['tomorrow', 'На завтра'],
            ['all', 'Все'],
            ['active', 'Активные'],
            ['tests', 'С тестом / ЦДЗ'],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setFilter(id)}
            className={`px-3.5 py-2 rounded-full text-xs font-medium whitespace-nowrap transition-all ${
              filter === id ? 'm3-pill-active font-semibold' : 'm3-card opacity-80 hover:opacity-100'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Grouped cards */}
      <div className="space-y-4">
        {grouped.map(([dateLabel, items]) => (
          <div key={dateLabel} className="space-y-2">
            <div className="text-xs font-semibold uppercase tracking-wider px-1" style={{ color: 'var(--m3-muted)' }}>
              {dateLabel}
            </div>
            <div className="m3-card rounded-[26px] divide-y divide-white/8 overflow-hidden">
              {items.map((hw) => (
                <div key={hw.id} className="p-4 flex items-start gap-3">
                  <button
                    type="button"
                    onClick={() => onToggleHomework(hw.id)}
                    className="mt-0.5 shrink-0 transition-transform active:scale-90"
                    aria-label="Переключить статус выполнения"
                  >
                    {hw.completed ? (
                      <CheckCircle2 className="w-5 h-5 text-emerald-400" />
                    ) : (
                      <Circle className="w-5 h-5 opacity-45 hover:opacity-85" />
                    )}
                  </button>

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`text-sm font-bold ${
                          hw.completed ? 'line-through opacity-55' : ''
                        }`}
                      >
                        {hw.subject}
                      </span>
                      {hw.urgent && !hw.completed && (
                        <span className="inline-flex items-center gap-1 text-[10px] px-2 py-0.5 rounded-full bg-rose-500/20 text-rose-300 border border-rose-500/30 shrink-0">
                          <AlertTriangle className="w-3 h-3" />
                          Точка
                        </span>
                      )}
                    </div>

                    <p
                      className={`text-xs mt-1 leading-relaxed ${
                        hw.completed ? 'line-through opacity-45' : ''
                      }`}
                      style={{ color: 'var(--m3-muted)' }}
                    >
                      {hw.text}
                    </p>

                    <div className="mt-2.5 flex flex-wrap items-center gap-2">
                      {hw.hasTest && (
                        <span
                          className="inline-flex items-center gap-1 text-[11px] px-2.5 py-1 rounded-full font-medium"
                          style={{
                            backgroundColor: 'var(--m3-accent-container)',
                            color: 'var(--m3-accent)',
                          }}
                        >
                          <Sparkles className="w-3 h-3" />
                          {hw.testTitle || 'Цифровой тест'}
                        </span>
                      )}

                      <button
                        type="button"
                        onClick={() => {
                          setCopied(false);
                          setAiModalItem(hw);
                        }}
                        className="inline-flex items-center gap-1.5 text-[11px] px-2.5 py-1 rounded-full bg-white/8 hover:bg-white/14 font-medium transition-colors"
                      >
                        <Bot className="w-3.5 h-3.5" style={{ color: 'var(--m3-accent)' }} />
                        <span>Экспорт в ИИ</span>
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ))}

        {grouped.length === 0 && (
          <div className="m3-card rounded-[24px] p-8 text-center text-sm" style={{ color: 'var(--m3-muted)' }}>
            Нет заданий по выбранному фильтру
          </div>
        )}
      </div>

      {/* AI Export Sheet Modal via Portal so it always sits above BottomDock */}
      {aiModalItem &&
        createPortal(
          <div className="fixed inset-0 z-[90] bg-black/75 backdrop-blur-md flex items-center justify-center p-4">
            <div className="w-full max-w-md m3-card-elevated rounded-[28px] p-5 space-y-4 shadow-2xl overflow-hidden flex flex-col max-h-[85vh]">
              <div className="flex items-center justify-between shrink-0">
                <div className="flex items-center gap-2.5">
                  <div
                    className="w-9 h-9 rounded-xl flex items-center justify-center"
                    style={{ backgroundColor: 'var(--m3-accent-container)', color: 'var(--m3-accent)' }}
                  >
                    <Bot className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="text-sm font-bold">Экспорт задания в ИИ</div>
                    <div className="text-[11px]" style={{ color: 'var(--m3-muted)' }}>
                      {aiModalItem.subject} · {aiModalItem.aiTasks.length} зад.
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setAiModalItem(null)}
                  aria-label="Закрыть окно экспорта"
                  className="p-2 rounded-full bg-white/8 hover:bg-white/15"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="max-h-[48vh] overflow-y-auto rounded-2xl bg-black/35 border border-white/10 p-3.5 text-[11px] font-mono leading-relaxed whitespace-pre-wrap">
                {buildAiExportText(aiModalItem)}
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => handleCopyAi(aiModalItem)}
                  className="flex-1 py-3 px-4 rounded-2xl m3-pill-active font-semibold text-xs flex items-center justify-center gap-2 transition-transform active:scale-[0.98]"
                >
                  {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                  <span>{copied ? 'JSON + промпт скопированы!' : 'Скопировать JSON + промпт'}</span>
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
};
