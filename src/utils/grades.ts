import type { GradeItem, PeriodKey, Subject } from '../types';

export function getPeriodGrades(subject: Subject, period: PeriodKey): GradeItem[] {
  if (period === 'year') {
    return [
      ...subject.gradesByPeriod.q1,
      ...subject.gradesByPeriod.q2,
      ...subject.gradesByPeriod.q3,
      ...subject.gradesByPeriod.q4,
    ];
  }
  return subject.gradesByPeriod[period] || [];
}

export function calcAverage(
  grades: Array<{ value: number; weight: number }>,
  weighted = true
): number | null {
  if (!grades.length) return null;
  let sum = 0;
  let totalWeight = 0;
  for (const g of grades) {
    const w = weighted ? Math.max(1, g.weight) : 1;
    sum += g.value * w;
    totalWeight += w;
  }
  return totalWeight > 0 ? sum / totalWeight : null;
}

export function forecastMark(
  avg: number | null,
  thresholds = { five: 4.6, four: 3.6, three: 2.6 }
): number | null {
  if (avg === null) return null;
  if (avg >= thresholds.five) return 5;
  if (avg >= thresholds.four) return 4;
  if (avg >= thresholds.three) return 3;
  return 2;
}

export function gradeColorClass(value: number): string {
  if (value >= 4.6 || value === 5) return 'text-emerald-400';
  if (value >= 3.6 || value === 4) return 'text-sky-400';
  if (value >= 2.6 || value === 3) return 'text-amber-400';
  return 'text-rose-400';
}

export function gradeBgClass(value: number): string {
  if (value === 5) return 'bg-emerald-500/20 text-emerald-300 border-emerald-500/35';
  if (value === 4) return 'bg-sky-500/20 text-sky-300 border-sky-500/35';
  if (value === 3) return 'bg-amber-500/20 text-amber-300 border-amber-500/35';
  return 'bg-rose-500/20 text-rose-300 border-rose-500/35';
}

export interface OutcomeOption {
  count: number;
  grade: number;
  weight: number;
  resultingAvg: number;
  label: string;
}

/**
 * Computes minimal sets of future 5s (or 4s) needed at weights x1, x2, x3
 * to reach target threshold (e.g. 4.60 for 5 or 3.60 for 4).
 */
export function computeOutcomeMatrix(
  grades: Array<{ value: number; weight: number }>,
  targetThreshold: number,
  weighted: boolean
): OutcomeOption[] {
  const currentAvg = calcAverage(grades, weighted);
  if (currentAvg !== null && currentAvg >= targetThreshold) return [];

  let baseSum = 0;
  let baseWeight = 0;
  for (const g of grades) {
    const w = weighted ? Math.max(1, g.weight) : 1;
    baseSum += g.value * w;
    baseWeight += w;
  }

  const weightsToTry = weighted ? [1, 2, 3] : [1];
  const options: OutcomeOption[] = [];

  for (const w of weightsToTry) {
    for (let count = 1; count <= 15; count++) {
      const nextAvg = (baseSum + 5 * w * count) / (baseWeight + w * count);
      if (nextAvg >= targetThreshold) {
        options.push({
          count,
          grade: 5,
          weight: w,
          resultingAvg: nextAvg,
          label: weighted && w > 1 ? `${count}× [5] ×${w}` : `${count}× [5]`,
        });
        break;
      }
    }
  }

  return options;
}

/**
 * Computes safety margin: how many 2s or 3s (at x1 weight) can be received
 * while staying >= current target threshold.
 */
export function computeSafetyMargin(
  grades: Array<{ value: number; weight: number }>,
  threshold: number,
  weighted: boolean
): { twos: number; threes: number } {
  const currentAvg = calcAverage(grades, weighted);
  if (currentAvg === null || currentAvg < threshold) {
    return { twos: 0, threes: 0 };
  }

  let baseSum = 0;
  let baseWeight = 0;
  for (const g of grades) {
    const w = weighted ? Math.max(1, g.weight) : 1;
    baseSum += g.value * w;
    baseWeight += w;
  }

  const maxOf = (val: number) => {
    let c = 0;
    while (c < 20) {
      const nextAvg = (baseSum + val * (c + 1)) / (baseWeight + (c + 1));
      if (nextAvg < threshold) break;
      c++;
    }
    return c;
  };

  return { twos: maxOf(2), threes: maxOf(3) };
}
