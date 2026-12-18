/**
 * Shape of the local sample data (garage.json).
 * Views never hard-code a price or a claim: everything they show comes from here.
 */

/** How sure we are about a statement. The whole product is built around this split. */
export type Certainty = 'certain' | 'estimated';

/** The three ways a driver can get the job done. */
export type OptionId = 'aso' | 'independent' | 'ownParts';

export type Urgency = 'soon' | 'upcoming' | 'later';

export interface Car {
  make: string;
  model: string;
  generation: string;
  years: string;
  engine: string;
  powerHp: number;
  /** Short plain name used in copy, e.g. "Mazda 3". */
  displayName: string;
  /** One-line spec, e.g. "2.0 benzyna · 120 KM". */
  specLine: string;
  vinMasked: string;
  mileageKm: number;
  /** ISO date the driver last confirmed the mileage. */
  mileageUpdatedAt: string;
}

export interface Advisor {
  name: string;
  role: string;
  badge: string;
  disclaimer: string;
}

export interface Money {
  typical: number;
  min: number;
  max: number;
}

/** One line of a price, e.g. parts or labour. */
export interface CostLine {
  id: 'parts' | 'labour';
  label: string;
  /** Plain-language detail shown under the label. */
  detail: string;
  amount: Money;
  certainty: Certainty;
  /** Where the number comes from, in plain Polish. */
  source: string;
}

export interface PriceOption {
  id: OptionId;
  /** Full label, e.g. "Warsztat niezależny". */
  label: string;
  /** Label short enough for a segmented control. */
  shortLabel: string;
  /** One sentence explaining who does what. */
  summary: string;
  total: Money;
  lines: CostLine[];
  /** An honest caveat specific to this option. */
  caveat: string;
}

export interface Part {
  id: string;
  name: string;
  /** What it is, for someone who knows nothing about cars. */
  plainName: string;
  brand: string;
  partNumber: string;
  quantityLabel: string;
  /** Price for the whole quantity, as listed on pl.autofixer.com on the `asOf` date. */
  price: number;
  /** True when the fit was confirmed against the car's VIN. */
  fitsCar: boolean;
  fitLabel: string;
  tier: 'economy' | 'standard' | 'premium';
}

export interface Due {
  urgency: Urgency;
  /** Short label for chips and lists, e.g. "w ciągu ok. 2 000 km". */
  label: string;
  /** Kilometres left, when the job is mileage-driven. */
  inKm?: number;
  /** ISO month (YYYY-MM), when the job is date-driven. */
  byMonth?: string;
  certainty: Certainty;
  /** Why we think it is due, in one plain sentence. */
  basis: string;
}

/** Wear of the part being replaced, when it can be estimated. */
export interface Wear {
  /** 0–100, how much of the typical life is used up. */
  usedPercent: number;
  kmSinceLast: number;
  lastChangedAtKm: number;
  typicalLifeKm: { min: number; max: number };
  certainty: Certainty;
}

/**
 * One statement in the advisor's explanation.
 * `variants` are different phrasings of the same fact; one is picked at random each time
 * the drawer opens. Texts may contain {tokens} resolved from the job's numbers.
 */
export interface Claim {
  id: string;
  /** Which option the claim belongs to; "all" applies to every option. */
  appliesTo: OptionId | 'all';
  certainty: Certainty;
  source: string;
  variants: string[];
}

export interface Explanation {
  intros: string[];
  claims: Claim[];
  closers: string[];
}

export interface Job {
  id: string;
  /** Plain title, e.g. "Hamulce z przodu". */
  title: string;
  /** What actually gets done, e.g. "Nowe tarcze i klocki". */
  subtitle: string;
  /** One sentence on why it matters to the driver. */
  why: string;
  icon: 'brakes' | 'service' | 'fluid' | 'battery';
  due: Due;
  wear?: Wear;
  /** Parts Autofixer sells for this job. Empty when the part is not in the offer. */
  parts: Part[];
  options: Record<OptionId, PriceOption>;
  explanation: Explanation;
}

export interface GarageData {
  /** ISO date the sample data describes. */
  asOf: string;
  car: Car;
  advisor: Advisor;
  /** Display order of the three options. */
  optionOrder: OptionId[];
  /** Jobs sorted by how soon they are due; the first one is the hero. */
  jobs: Job[];
}
