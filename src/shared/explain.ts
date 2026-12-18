import { certainShare, partsTotal } from '@/data';
import type { Certainty, Job, OptionId } from '@/data';
import { formatKm, formatNumber, formatPLN, formatPLNExact, formatPLNRange } from './format';

/** One sentence of the advisor's answer, ready to render. */
export interface ComposedClaim {
  id: string;
  text: string;
  certainty: Certainty;
  source: string;
}

export interface ComposedExplanation {
  intro: string;
  claims: ComposedClaim[];
  closer: string;
  /** Share (0–1) of the typical total that rests on certain numbers. */
  certainShare: number;
}

/** Picks an item different from the previous pick whenever there is a choice. */
function pickFresh<T>(items: T[], previous: T | undefined): T {
  if (items.length <= 1) return items[0];
  const pool = items.filter((item) => item !== previous);
  return pool[Math.floor(Math.random() * pool.length)];
}

/** Replaces {tokens} in a claim with numbers from the job, so copy can never drift from data. */
function fillTokens(template: string, job: Job, optionId: OptionId): string {
  const option = job.options[optionId];
  const parts = option.lines.find((line) => line.id === 'parts');
  const labour = option.lines.find((line) => line.id === 'labour');
  const saving = job.options.independent.total.typical - job.options.ownParts.total.typical;

  const values: Record<string, string> = {
    total: formatPLN(option.total.typical),
    totalMin: formatPLN(option.total.min),
    totalMax: formatPLN(option.total.max),
    totalRange: formatPLNRange(option.total.min, option.total.max),
    parts: parts ? formatPLN(parts.amount.typical) : '',
    labour: labour ? formatPLN(labour.amount.typical) : '',
    labourRange: labour ? formatPLNRange(labour.amount.min, labour.amount.max) : '',
    partsPrice: formatPLNExact(partsTotal(job)),
    saving: formatPLN(Math.max(saving, 0)),
    kmSince: job.wear ? formatKm(job.wear.kmSinceLast) : '',
    lastKm: job.wear ? formatKm(job.wear.lastChangedAtKm) : '',
    lifeRange: job.wear
      ? `${formatNumber(job.wear.typicalLifeKm.min)}–${formatKm(job.wear.typicalLifeKm.max)}`
      : '',
  };

  return template.replace(/\{(\w+)\}/g, (match, key: string) => values[key] ?? match);
}

// Remembers the last phrasing per slot so two openings in a row never read the same.
const lastPick = new Map<string, string>();

function pickRemembered(slot: string, variants: string[]): string {
  const choice = pickFresh(variants, lastPick.get(slot));
  lastPick.set(slot, choice);
  return choice;
}

/**
 * Builds the advisor's explanation for one job and one price option.
 * Wording is picked at random from local data on every call, so each time the
 * drawer opens the text differs while the facts and numbers stay the same.
 */
export function composeExplanation(job: Job, optionId: OptionId): ComposedExplanation {
  const { intros, claims, closers } = job.explanation;

  return {
    intro: pickRemembered(`${job.id}:intro`, intros),
    claims: claims
      .filter((claim) => claim.appliesTo === 'all' || claim.appliesTo === optionId)
      .map((claim) => ({
        id: claim.id,
        text: fillTokens(pickRemembered(`${job.id}:${claim.id}`, claim.variants), job, optionId),
        certainty: claim.certainty,
        source: claim.source,
      })),
    closer: pickRemembered(`${job.id}:closer`, closers),
    certainShare: certainShare(job.options[optionId]),
  };
}

export const CERTAINTY_LABEL: Record<Certainty, string> = {
  certain: 'Pewne',
  estimated: 'Szacunek',
};
