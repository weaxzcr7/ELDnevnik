import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ChevronDown,
  ChevronRight,
  RotateCcw,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
} from 'lucide-react';
import type { DiaryData, GradeItem, PeriodKey, Subject } from '../types';
import {
  calcAverage,
  computeOutcomeMatrix,
  computeSafetyMargin,
  forecastMark,
  getPeriodGrades,
  gradeBgClass,
  gradeColorClass,
} from '../utils/grades';

interface GradesScreenProps {
  diary: DiaryData;
  selectedSubjectId: string | null;
  onSelectSubject: (id: string | null) => void;
}

const PERIODS: Array<{ id: PeriodKey; label: string }> = [
  { id: 'q1', label: '1 четв.' },
  { id: 'q2', label: '2 четв.' },
  { id: 'q3', label: '3 четв.' },
  { id: 'q4', label: '4 четв.' },
  { id: 'year', label: 'Весь год' },
];

export const GradesScreen: React.FC<GradesScreenProps> = ({
  diary,
  selectedSubjectId,
  onSelectSubject,
}) => {
  const [period, setPeriod] = useState<PeriodKey>('q2');
  const [fixableOpen, setFixableOpen] = useState(true);
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const selectedSubject = useMemo(
    () => diary.subjects.find((s) => s.id === selectedSubjectId) || null,
    [diary.subjects, selectedSubjectId]
  );

  const subjectSummaries = useMemo(() => {
    return diary.subjects.map((subj) => {
      const grades = getPeriodGrades(subj, period);
      const avg = calcAverage(grades, true);
      const forecast = forecastMark(avg, subj.thresholds);
      return { subj, grades, avg, forecast };
    });
  }, [diary.subjects, period]);

  const overallGpa = useMemo(() => {
    const avgs = subjectSummaries
      .map((item) => item.avg)
      .filter((v): v is number => v !== null);
    if (!avgs.length) return null;
    return avgs.reduce((a, b) => a + b, 0) / avgs.length;
  }, [subjectSummaries]);

  const fixableGrades = useMemo(() => {
    const items: Array<{ subj: Subject; grade: GradeItem }> = [];
    for (const { subj, grades } of subjectSummaries) {
      for (const grade of grades) {
        if (grade.fixable || grade.value <= 2) {
          items.push({ subj, grade });
        }
      }
    }
    return items;
  }, [subjectSummaries]);

  if (selectedSubject) {
    return (
      <SubjectCalculatorView
        subject={selectedSubject}
        period={period}
        onBack={() => onSelectSubject(null)}
      />
    );
  }

  return (
    <div className="space-y-4 animate-expressive">
      {/* Header */}
      <div className="flex items-center justify-between px-1">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Оценки</h1>
          <p className="text-xs mt-0.5" style={{ color: 'var(--m3-muted)' }}>
            Честный GPA · Взвешенный расчёт
          </p>
        </div>
        <div className="m3-card rounded-2xl px-3.5 py-2 text-right">
          <div className="text-lg font-bold tabular-nums" style={{ color: 'var(--m3-accent)' }}>
            {overallGpa !== null ? overallGpa.toFixed(2) : '—'}
          </div>
        </div>
      </div>

      {/* Period selector */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
        {PERIODS.map((p) => (
          <button
            key={p.id}
            type="button"
            onClick={() => setPeriod(p.id)}
            className={`px-3.5 py-2 rounded-full text-xs font-medium whitespace-nowrap transition-all ${
              period === p.id
                ? 'm3-pill-active font-semibold'
                : 'm3-card opacity-80 hover:opacity-100'
            }`}
          >
            {p.label}
          </button>
        ))}
      </div>

      {/* Fixable Grades Alert Block */}
      {fixableGrades.length > 0 && (
        <div className="rounded-[24px] bg-amber-500/12 border border-amber-400/25 overflow-hidden">
          <button
            type="button"
            onClick={() => setFixableOpen((v) => !v)}
            className="w-full px-4 py-3 flex items-center justify-between text-left"
          >
            <div className="flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-300" />
              <span className="text-sm font-bold text-amber-200">Можно исправить</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-amber-400/20 text-amber-200">
                {fixableGrades.length} оценка
              </span>
              <ChevronDown
                className={`w-4 h-4 text-amber-200 transition-transform ${
                  fixableOpen ? 'rotate-180' : ''
                }`}
              />
            </div>
          </button>

          {fixableOpen && (
            <div className="px-4 pb-3.5 space-y-2">
              {fixableGrades.map(({ subj, grade }) => (
                <button
                  key={grade.id}
                  type="button"
                  onClick={() => onSelectSubject(subj.id)}
                  className="w-full rounded-2xl p-3 bg-black/25 flex items-center justify-between text-left hover:bg-black/35 transition-colors"
                >
                  <div>
                    <div className="text-sm font-semibold">{subj.name}</div>
                    <div className="text-xs text-amber-200/80 mt-0.5">
                      {grade.deadline || 'Требует закрытия'} · {grade.date}
                    </div>
                  </div>
                  <div className="w-9 h-9 rounded-xl bg-amber-500/25 border border-amber-400/40 flex items-center justify-center font-bold text-amber-200">
                    {grade.value}
                    <sup className="text-[9px] ml-0.5">{grade.weight}</sup>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Subjects List */}
      <div className="space-y-2.5">
        {subjectSummaries.map(({ subj, grades, avg, forecast }) => {
          const isExpanded = expandedId === subj.id;
          return (
            <div key={subj.id} className="m3-card rounded-[24px] overflow-hidden">
              <div className="p-4 flex items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => onSelectSubject(subj.id)}
                  className="flex-1 text-left min-w-0"
                >
                  <div className="text-sm font-bold truncate">{subj.name}</div>
                  <div className="text-xs mt-0.5" style={{ color: 'var(--m3-muted)' }}>
                    {grades.length} оценок · Прогноз: {forecast ?? '—'}
                  </div>
                </button>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => onSelectSubject(subj.id)}
                    className={`px-3 py-1.5 rounded-2xl text-sm font-bold tabular-nums border ${
                      avg !== null
                        ? gradeBgClass(forecast || 4)
                        : 'bg-white/5 border-white/10 opacity-60'
                    }`}
                  >
                    {avg !== null ? avg.toFixed(2) : '—'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setExpandedId(isExpanded ? null : subj.id)}
                    className="p-2 rounded-full bg-white/5 hover:bg-white/10"
                    aria-label="Развернуть оценки"
                  >
                    <ChevronDown
                      className={`w-4 h-4 transition-transform ${isExpanded ? 'rotate-180' : ''}`}
                    />
                  </button>
                </div>
              </div>

              {isExpanded && (
                <div className="px-4 pb-4 pt-1 border-t border-white/8 space-y-3">
                  {grades.length > 0 ? (
                    <div className="flex flex-wrap gap-2 pt-2">
                      {grades.map((g) => (
                        <div
                          key={g.id}
                          className={`px-2.5 py-1.5 rounded-xl border text-xs flex items-center gap-1.5 ${gradeBgClass(
                            g.value
                          )}`}
                          title={`${g.type} · ${g.date}`}
                        >
                          <span className="font-bold text-sm">
                            {g.value}
                            {g.weight > 1 && <sup className="text-[9px] ml-0.5">{g.weight}</sup>}
                          </span>
                          <span className="opacity-75 text-[11px]">{g.date}</span>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="text-xs pt-2" style={{ color: 'var(--m3-muted)' }}>
                      В этом периоде пока нет оценок
                    </div>
                  )}

                  <button
                    type="button"
                    onClick={() => onSelectSubject(subj.id)}
                    className="w-full py-2.5 rounded-2xl text-xs font-semibold flex items-center justify-center gap-1.5 m3-container-tint"
                    style={{ color: 'var(--m3-accent)' }}
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>Открыть калькулятор оценок и матрицу исходов</span>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};

interface SubjectCalculatorViewProps {
  subject: Subject;
  period: PeriodKey;
  onBack: () => void;
}

const SubjectCalculatorView: React.FC<SubjectCalculatorViewProps> = ({
  subject,
  period,
  onBack,
}) => {
  const baseGrades = useMemo(() => getPeriodGrades(subject, period), [subject, period]);

  const [weighted, setWeighted] = useState(true);
  const [selectedWeight, setSelectedWeight] = useState(1);
  const [sandboxGrades, setSandboxGrades] = useState<Array<{ id: string; value: number; weight: number }>>([]);
  const [excludedIds, setExcludedIds] = useState<Set<string>>(new Set());
  const [replacedMap, setReplacedMap] = useState<Record<string, number>>({});
  const [thresholds, setThresholds] = useState(subject.thresholds);
  const [showThresholdConfig, setShowThresholdConfig] = useState(false);

  const effectiveGrades = useMemo(() => {
    const activeBase = baseGrades
      .filter((g) => !excludedIds.has(g.id))
      .map((g) => ({
        id: g.id,
        value: replacedMap[g.id] ?? g.value,
        weight: g.weight,
        isSandbox: false,
      }));
    const added = sandboxGrades.map((g) => ({ ...g, isSandbox: true }));
    return [...activeBase, ...added];
  }, [baseGrades, excludedIds, replacedMap, sandboxGrades]);

  const baseAvg = useMemo(() => calcAverage(baseGrades, weighted), [baseGrades, weighted]);
  const baseForecast = forecastMark(baseAvg, thresholds);

  const currentAvg = useMemo(
    () => calcAverage(effectiveGrades, weighted),
    [effectiveGrades, weighted]
  );
  const currentForecast = forecastMark(currentAvg, thresholds);

  const toFiveOptions = useMemo(
    () => computeOutcomeMatrix(effectiveGrades, thresholds.five, weighted),
    [effectiveGrades, thresholds.five, weighted]
  );
  const toFourOptions = useMemo(() => {
    if (currentAvg !== null && currentAvg >= thresholds.four) return [];
    // Compute minimal 5s or 4s to reach 4
    const res = [];
    for (const targetVal of [5, 4]) {
      let baseSum = 0;
      let baseWeight = 0;
      for (const g of effectiveGrades) {
        const w = weighted ? g.weight : 1;
        baseSum += g.value * w;
        baseWeight += w;
      }
      for (const w of weighted ? [1, 2] : [1]) {
        for (let c = 1; c <= 12; c++) {
          const next = (baseSum + targetVal * w * c) / (baseWeight + w * c);
          if (next >= thresholds.four) {
            res.push({
              count: c,
              grade: targetVal,
              weight: w,
              resultingAvg: next,
              label: weighted && w > 1 ? `${c}× [${targetVal}] ×${w}` : `${c}× [${targetVal}]`,
            });
            break;
          }
        }
      }
    }
    return res.slice(0, 3);
  }, [effectiveGrades, currentAvg, thresholds.four, weighted]);

  const safetyThreshold =
    currentAvg !== null && currentAvg >= thresholds.five
      ? thresholds.five
      : currentAvg !== null && currentAvg >= thresholds.four
        ? thresholds.four
        : thresholds.three;

  const safetyLabel =
    currentAvg !== null && currentAvg >= thresholds.five
      ? '5'
      : currentAvg !== null && currentAvg >= thresholds.four
        ? '4'
        : '3';

  const safetyMargin = useMemo(
    () => computeSafetyMargin(effectiveGrades, safetyThreshold, weighted),
    [effectiveGrades, safetyThreshold, weighted]
  );

  const addSandboxGrade = (value: number, weight = selectedWeight, count = 1) => {
    const items = Array.from({ length: count }, (_, idx) => ({
      id: `sb-${Date.now()}-${Math.random()}-${idx}`,
      value,
      weight,
    }));
    setSandboxGrades((prev) => [...prev, ...items]);
  };

  const toggleExistingGrade = (g: GradeItem) => {
    // Cycle: normal -> replaced with 5 (if < 5) -> excluded -> normal
    if (g.value < 5 && replacedMap[g.id] === undefined && !excludedIds.has(g.id)) {
      setReplacedMap((prev) => ({ ...prev, [g.id]: 5 }));
      return;
    }
    if (!excludedIds.has(g.id)) {
      setReplacedMap((prev) => {
        const copy = { ...prev };
        delete copy[g.id];
        return copy;
      });
      setExcludedIds((prev) => new Set(prev).add(g.id));
      return;
    }
    setExcludedIds((prev) => {
      const next = new Set(prev);
      next.delete(g.id);
      return next;
    });
  };

  const resetSandbox = () => {
    setSandboxGrades([]);
    setExcludedIds(new Set());
    setReplacedMap({});
  };

  const progressPercent =
    currentAvg !== null ? Math.min(100, Math.max(0, ((currentAvg - 2) / 3) * 100)) : 0;

  return (
    <div className="space-y-4 animate-expressive">
      {/* Top Bar */}
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={onBack}
          className="p-2.5 rounded-full m3-card hover:border-white/25"
          aria-label="Назад к оценкам"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <div className="flex-1 min-w-0">
          <h1 className="text-base font-bold truncate">{subject.name}</h1>
          <p className="text-[11px] truncate" style={{ color: 'var(--m3-muted)' }}>
            Пороги школы: {thresholds.three.toFixed(2)} / {thresholds.four.toFixed(2)} /{' '}
            {thresholds.five.toFixed(2)}
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowThresholdConfig((v) => !v)}
          className="p-2.5 rounded-full m3-card hover:border-white/25"
          aria-label="Настроить пороги"
        >
          <SlidersHorizontal className="w-4 h-4" style={{ color: 'var(--m3-accent)' }} />
        </button>
      </div>

      {showThresholdConfig && (
        <div className="m3-card rounded-[24px] p-4 space-y-3">
          <div className="text-xs font-semibold">Школьные пороги округления</div>
          <div className="grid grid-cols-3 gap-2">
            {(
              [
                ['three', 'На «3»'],
                ['four', 'На «4»'],
                ['five', 'На «5»'],
              ] as const
            ).map(([key, label]) => (
              <div key={key} className="bg-black/25 rounded-xl p-2">
                <div className="text-[10px]" style={{ color: 'var(--m3-muted)' }}>
                  {label}
                </div>
                <input
                  type="number"
                  step="0.05"
                  min="2"
                  max="4.95"
                  value={thresholds[key]}
                  onChange={(e) =>
                    setThresholds((prev) => ({
                      ...prev,
                      [key]: Number(e.target.value) || prev[key],
                    }))
                  }
                  className="w-full bg-transparent text-sm font-bold tabular-nums outline-none mt-0.5"
                />
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Forecast Banner */}
      <div className="m3-card rounded-[28px] p-5 space-y-4">
        <div className="flex items-start justify-between">
          <div>
            <div className="text-xs font-medium" style={{ color: 'var(--m3-muted)' }}>
              Прогноз среднего балла
            </div>
            <div className={`text-4xl font-extrabold tabular-nums mt-1 ${gradeColorClass(currentAvg ?? 4)}`}>
              {currentAvg !== null ? currentAvg.toFixed(2) : '—'}
            </div>
            <div className="text-xs mt-1" style={{ color: 'var(--m3-muted)' }}>
              База: {baseAvg !== null ? baseAvg.toFixed(2) : '—'} (итог {baseForecast ?? '—'})
            </div>
          </div>

          <div
            className={`w-16 h-16 rounded-[20px] border flex flex-col items-center justify-center ${gradeBgClass(
              currentForecast ?? 4
            )}`}
          >
            <span className="text-2xl font-extrabold leading-none">{currentForecast ?? '—'}</span>
            <span className="text-[10px] mt-1 opacity-80">итог</span>
          </div>
        </div>

        {/* Scale Bar */}
        <div className="space-y-1.5">
          <div className="h-2.5 w-full rounded-full bg-black/35 overflow-hidden relative">
            <div
              className="h-full rounded-full transition-all duration-300"
              style={{
                width: `${progressPercent}%`,
                background: 'linear-gradient(90deg, #f43f5e, #f59e0b, #38bdf8, #34d399)',
              }}
            />
          </div>
          <div className="flex justify-between text-[10px] tabular-nums" style={{ color: 'var(--m3-muted)' }}>
            <span>2.0</span>
            <span>3: {thresholds.three.toFixed(2)}</span>
            <span>4: {thresholds.four.toFixed(2)}</span>
            <span>5: {thresholds.five.toFixed(2)}</span>
            <span>5.0</span>
          </div>
        </div>

        {/* Weighted / Unweighted Switcher */}
        <div className="flex items-center gap-2">
          <div className="flex-1 grid grid-cols-2 gap-1 p-1 rounded-2xl bg-black/25">
            <button
              type="button"
              onClick={() => setWeighted(true)}
              className={`py-2 rounded-xl text-xs font-medium transition-all ${
                weighted ? 'm3-pill-active font-semibold' : 'opacity-70'
              }`}
            >
              ✓ Взвешенный
            </button>
            <button
              type="button"
              onClick={() => setWeighted(false)}
              className={`py-2 rounded-xl text-xs font-medium transition-all ${
                !weighted ? 'm3-pill-active font-semibold' : 'opacity-70'
              }`}
            >
              Без весов
            </button>
          </div>
          {(sandboxGrades.length > 0 || excludedIds.size > 0 || Object.keys(replacedMap).length > 0) && (
            <button
              type="button"
              onClick={resetSandbox}
              className="p-2.5 rounded-2xl bg-white/10 hover:bg-white/15"
              title="Сбросить песочницу"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Sandbox Controls */}
      <div className="m3-card rounded-[26px] p-4 space-y-3">
        <div className="text-xs font-semibold">Добавить оценки в песочницу</div>

        {weighted && (
          <div className="grid grid-cols-5 gap-1.5">
            {[1, 2, 3, 4, 5].map((w) => (
              <button
                key={w}
                type="button"
                onClick={() => setSelectedWeight(w)}
                className={`py-1.5 rounded-xl text-xs font-semibold transition-all ${
                  selectedWeight === w ? 'm3-pill-active' : 'bg-black/25 opacity-75 hover:opacity-100'
                }`}
              >
                ×{w}
              </button>
            ))}
          </div>
        )}

        <div className="grid grid-cols-4 gap-2">
          {([5, 4, 3, 2] as const).map((val) => (
            <button
              key={val}
              type="button"
              onClick={() => addSandboxGrade(val)}
              className={`py-3 rounded-2xl border text-lg font-extrabold transition-transform active:scale-95 ${gradeBgClass(
                val
              )}`}
            >
              {val}
            </button>
          ))}
        </div>
      </div>

      {/* Outcome Matrix & Safety Margin */}
      <div className="m3-card rounded-[26px] p-4 space-y-3.5">
        <div className="text-sm font-bold">Матрица исходов</div>

        {toFiveOptions.length > 0 && (
          <div className="space-y-1.5">
            <div className="text-xs" style={{ color: 'var(--m3-muted)' }}>
              До «5» (от {thresholds.five.toFixed(2)}) — нажми для добавления:
            </div>
            <div className="flex flex-wrap gap-2">
              {toFiveOptions.map((opt, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => addSandboxGrade(opt.grade, opt.weight, opt.count)}
                  className="px-3 py-1.5 rounded-xl bg-emerald-500/18 border border-emerald-500/35 text-emerald-300 text-xs font-semibold hover:bg-emerald-500/25 transition-colors"
                >
                  {opt.label} → {opt.resultingAvg.toFixed(2)}
                </button>
              ))}
            </div>
          </div>
        )}

        {toFourOptions.length > 0 && (
          <div className="space-y-1.5">
            <div className="text-xs" style={{ color: 'var(--m3-muted)' }}>
              До «4» (от {thresholds.four.toFixed(2)}) — нажми для добавления:
            </div>
            <div className="flex flex-wrap gap-2">
              {toFourOptions.map((opt, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => addSandboxGrade(opt.grade, opt.weight, opt.count)}
                  className="px-3 py-1.5 rounded-xl bg-sky-500/18 border border-sky-500/35 text-sky-300 text-xs font-semibold hover:bg-sky-500/25 transition-colors"
                >
                  {opt.label} → {opt.resultingAvg.toFixed(2)}
                </button>
              ))}
            </div>
          </div>
        )}

        {currentAvg !== null && currentAvg >= thresholds.three && (
          <div className="rounded-2xl p-3.5 m3-container-tint flex items-start gap-3">
            <ShieldCheck className="w-5 h-5 shrink-0 mt-0.5" style={{ color: 'var(--m3-accent)' }} />
            <div>
              <div className="text-xs font-bold">
                Запас прочности для «{safetyLabel}» (от {safetyThreshold.toFixed(2)})
              </div>
              <div className="text-xs mt-0.5" style={{ color: 'var(--m3-muted)' }}>
                Можно получить с весом ×1: двоек —{' '}
                <span className="font-semibold text-white">{safetyMargin.twos} шт.</span>, троек —{' '}
                <span className="font-semibold text-white">{safetyMargin.threes} шт.</span>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Interactive Current & Sandbox Grades */}
      <div className="m3-card rounded-[26px] p-4 space-y-2.5">
        <div className="flex items-center justify-between">
          <span className="text-sm font-bold">Текущие оценки ({effectiveGrades.length})</span>
          <span className="text-[11px]" style={{ color: 'var(--m3-muted)' }}>
            Нажмите на оценку
          </span>
        </div>
        <p className="text-[11px]" style={{ color: 'var(--m3-muted)' }}>
          Нажмите на существующую оценку, чтобы симулировать исправление на «5» или временно исключить её.
        </p>

        <div className="flex flex-wrap gap-2 pt-1">
          {baseGrades.map((g) => {
            const isExcluded = excludedIds.has(g.id);
            const replaced = replacedMap[g.id];
            const val = replaced ?? g.value;
            return (
              <button
                key={g.id}
                type="button"
                onClick={() => toggleExistingGrade(g)}
                className={`px-3 py-2 rounded-xl border text-sm font-bold transition-all ${
                  isExcluded
                    ? 'bg-white/5 border-white/10 opacity-35 line-through'
                    : replaced
                      ? 'bg-emerald-500/25 border-emerald-400 text-emerald-200 ring-2 ring-emerald-400/30'
                      : gradeBgClass(val)
                }`}
                title={
                  isExcluded
                    ? 'Исключена (нажмите для возврата)'
                    : replaced
                      ? 'Заменена на 5 (нажмите чтобы исключить)'
                      : `${g.type} · ${g.date}`
                }
              >
                {val}
                {g.weight > 1 && <sup className="text-[10px] ml-0.5">{g.weight}</sup>}
              </button>
            );
          })}

          {sandboxGrades.map((g) => (
            <button
              key={g.id}
              type="button"
              onClick={() => setSandboxGrades((prev) => prev.filter((item) => item.id !== g.id))}
              className={`px-3 py-2 rounded-xl border-2 border-dashed text-sm font-bold transition-all ${gradeBgClass(
                g.value
              )}`}
              title="Оценка из песочницы (нажмите для удаления)"
            >
              +{g.value}
              {g.weight > 1 && <sup className="text-[10px] ml-0.5">{g.weight}</sup>}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};
