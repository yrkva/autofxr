import { garage } from '@/data';
import type { Certainty, Job, PriceOption } from '@/data';
import { formatKm, formatNumber } from '@/shared/format';

import { NBSP } from './theme';

/** What the dial measures for a job. */
export type DialKind = 'wear' | 'time' | 'open';

/** Everything the dial needs to draw one job. Positions are 0–1 along the arc. */
export interface DialModel {
  kind: DialKind;
  certainty: Certainty;
  /** Where the arc ends. */
  value: number;
  /** The stretch the true value may lie in. Collapses onto `value` when the date is certain. */
  band: { from: number; to: number };
  eyebrow: string;
  /** "ok." in front of the headline, for estimated numbers. */
  approx: boolean;
  headline: string;
  /** Small line under the job name. */
  note: string;
  scale: { start: string; end: string };
}

/** The time dial always spans one year, so two dated jobs can be compared at a glance. */
const TIME_HORIZON_MONTHS = 12;

const MONTHS_NOMINATIVE = [
  'styczeń', 'luty', 'marzec', 'kwiecień', 'maj', 'czerwiec',
  'lipiec', 'sierpień', 'wrzesień', 'październik', 'listopad', 'grudzień',
];

function clamp01(value: number): number {
  return Math.min(1, Math.max(0, value));
}

/** "2027-03" -> "marzec 2027". */
export function monthName(isoMonth: string): string {
  const [year, month] = isoMonth.split('-').map(Number);
  return `${MONTHS_NOMINATIVE[month - 1]} ${year}`;
}

/** Whole months from the date the data describes to the given month. */
export function monthsUntil(isoMonth: string): number {
  const [year, month] = isoMonth.split('-').map(Number);
  const [nowYear, nowMonth] = garage.asOf.split('-').map(Number);
  return Math.max(0, (year - nowYear) * 12 + (month - nowMonth));
}

/** 1 miesiąc, 3 miesiące, 5 miesięcy. */
function monthsLabel(count: number): string {
  const lastTwo = count % 100;
  const last = count % 10;
  if (count === 1) return `1${NBSP}miesiąc`;
  if (last >= 2 && last <= 4 && (lastTwo < 12 || lastTwo > 14)) return `${count}${NBSP}miesiące`;
  return `${count}${NBSP}miesięcy`;
}

/** 40000 -> "40 tys." */
export function formatThousands(km: number): string {
  return `${formatNumber(km / 1000)}${NBSP}tys.`;
}

function wearDial(job: Job, wear: NonNullable<Job['wear']>): DialModel {
  // The dial is the longest typical life. Pads usually give up somewhere between
  // the shortest and the longest life, and that stretch is the uncertain zone.
  const { min, max } = wear.typicalLifeKm;
  return {
    kind: 'wear',
    certainty: wear.certainty,
    value: clamp01(wear.usedPercent / 100),
    band: { from: clamp01(min / max), to: 1 },
    eyebrow: 'Wymiana najpóźniej za',
    approx: job.due.certainty === 'estimated',
    headline: job.due.inKm !== undefined ? formatKm(job.due.inKm) : job.due.label,
    note: `zużycie ok. ${wear.usedPercent}${NBSP}%`,
    scale: { start: 'nowe', end: 'zużyte' },
  };
}

function timeDial(job: Job, byMonth: string): DialModel {
  const left = monthsUntil(byMonth);
  const value = clamp01(1 - left / TIME_HORIZON_MONTHS);
  const orByKm = job.due.inKm !== undefined ? ` lub za ${formatKm(job.due.inKm)}` : '';
  return {
    kind: 'time',
    certainty: job.due.certainty,
    value,
    band: { from: value, to: value },
    eyebrow: 'Do terminu',
    approx: job.due.certainty === 'estimated',
    headline: left === 0 ? 'w tym miesiącu' : monthsLabel(left),
    note: `${monthName(byMonth)}${orByKm}`,
    scale: { start: 'za rok', end: 'termin' },
  };
}

/**
 * A job with no kilometres and no month in the data. The dial does not invent
 * a number for it: the whole arc is uncertain and the words carry the answer.
 */
function openDial(job: Job): DialModel {
  return {
    kind: 'open',
    certainty: job.due.certainty,
    value: 0.5,
    band: { from: 0, to: 1 },
    eyebrow: 'Termin',
    approx: false,
    headline: job.due.label,
    note: 'nie da się wskazać miesiąca',
    scale: { start: 'za rok', end: 'termin' },
  };
}

export function dialFor(job: Job): DialModel {
  if (job.wear) return wearDial(job, job.wear);
  if (job.due.byMonth) return timeDial(job, job.due.byMonth);
  return openDial(job);
}

/** Short label for the time axis above a job card. */
export function axisLabel(job: Job): string {
  if (job.due.byMonth) return monthName(job.due.byMonth);
  if (job.due.inKm !== undefined) {
    const approx = job.due.certainty === 'estimated' ? 'ok. ' : '';
    return `do ${approx}${formatKm(job.due.inKm)}`;
  }
  return job.due.label;
}

/** The part of an option's typical total that comes from certain numbers, in zł. */
export function certainAmount(option: PriceOption): number {
  return option.lines
    .filter((line) => line.certainty === 'certain')
    .reduce((sum, line) => sum + line.amount.typical, 0);
}
