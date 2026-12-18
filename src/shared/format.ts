const NBSP = ' ';

/** 1950 -> "1 950" with a non-breaking space, the way Polish prices are written. */
export function formatNumber(value: number): string {
  return Math.round(value)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, NBSP);
}

/** 1950 -> "1 950 zł". */
export function formatPLN(value: number): string {
  return `${formatNumber(value)}${NBSP}zł`;
}

/** A catalogue price to the grosz: 483.06 -> "483,06 zł". Whole amounts drop the decimals. */
export function formatPLNExact(value: number): string {
  if (Number.isInteger(value)) return formatPLN(value);
  const [whole, fraction] = value.toFixed(2).split('.');
  return `${formatNumber(Number(whole))},${fraction}${NBSP}zł`;
}

/** 650, 1000 -> "650–1 000 zł". */
export function formatPLNRange(min: number, max: number): string {
  return min === max ? formatPLN(min) : `${formatNumber(min)}–${formatPLN(max)}`;
}

/** 50400 -> "50 400 km". */
export function formatKm(value: number): string {
  return `${formatNumber(value)}${NBSP}km`;
}
