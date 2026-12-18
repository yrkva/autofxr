import raw from './garage.json';
import type { GarageData, Job, OptionId, PriceOption } from './types';

export * from './types';

// JSON imports widen unions to `string`, so the cast goes through `unknown`.
// The shape is kept honest by src/data/types.ts.
export const garage = raw as unknown as GarageData;

export const car = garage.car;
export const advisor = garage.advisor;
export const jobs = garage.jobs;
export const optionOrder = garage.optionOrder;

/** The job the home screen leads with: the first one in the urgency-sorted list. */
export const nextJob: Job = garage.jobs[0];

export function getJob(id: string): Job | undefined {
  return garage.jobs.find((job) => job.id === id);
}

export function getOptions(job: Job): PriceOption[] {
  return garage.optionOrder.map((id: OptionId) => job.options[id]);
}

/** Catalogue price of all parts for a job: the one number Autofixer knows exactly. */
export function partsTotal(job: Job): number {
  // Prices carry grosze, so the sum is rounded back to two places.
  return Math.round(job.parts.reduce((sum, part) => sum + part.price, 0) * 100) / 100;
}

/** Share (0–1) of an option's typical total that rests on certain numbers. */
export function certainShare(option: PriceOption): number {
  const certain = option.lines
    .filter((line) => line.certainty === 'certain')
    .reduce((sum, line) => sum + line.amount.typical, 0);
  return option.total.typical === 0 ? 0 : certain / option.total.typical;
}
