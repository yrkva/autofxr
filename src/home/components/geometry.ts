/**
 * SVG path builders. The dial ones are worklets, so the same code draws the
 * static mini dials and the animated hero on the UI thread.
 * Dial positions are 0–1 along the arc, clockwise from the lower-left end.
 */

export interface DialGeometry {
  cx: number;
  cy: number;
  /** Radius of the centre line of the stroke. */
  r: number;
  /** Stroke width of the arc. */
  width: number;
}

const START_DEG = 135;
export const SWEEP_DEG = 270;
const DEG = Math.PI / 180;

function clamp01(value: number): number {
  'worklet';
  return Math.min(1, Math.max(0, value));
}

function fix(value: number): string {
  'worklet';
  return value.toFixed(2);
}

export function dialPoint(g: DialGeometry, t: number, radius: number = g.r) {
  'worklet';
  const angle = (START_DEG + SWEEP_DEG * t) * DEG;
  return { x: g.cx + radius * Math.cos(angle), y: g.cy + radius * Math.sin(angle) };
}

/** An arc along the dial. A zero-length range yields a path that draws nothing. */
export function arcPath(g: DialGeometry, from: number, to: number): string {
  'worklet';
  const a = clamp01(from);
  const b = clamp01(to);
  const start = dialPoint(g, a);
  if (b - a < 0.0005) return `M${fix(start.x)} ${fix(start.y)}`;
  const end = dialPoint(g, b);
  const large = (b - a) * SWEEP_DEG > 180 ? 1 : 0;
  return `M${fix(start.x)} ${fix(start.y)}A${g.r} ${g.r} 0 ${large} 1 ${fix(end.x)} ${fix(end.y)}`;
}

/**
 * Slanted hatch marks across the stroke, between two positions.
 * Marks sit on a fixed grid of the dial, so when the range grows or shrinks
 * the hatching is revealed or covered instead of sliding along the arc.
 */
export function hatchPath(g: DialGeometry, from: number, to: number, stepDeg: number): string {
  'worklet';
  const step = stepDeg / SWEEP_DEG;
  const half = g.width / 2 - 1;
  // Lean each mark by half the stroke width at both ends: a 45° hatch.
  const lean = half / g.r / (SWEEP_DEG * DEG);
  const a = clamp01(from) + lean;
  const b = clamp01(to) - lean;

  let d = '';
  for (let i = Math.ceil(a / step); i * step <= b; i += 1) {
    const t = i * step;
    const inner = dialPoint(g, t - lean, g.r - half);
    const outer = dialPoint(g, t + lean, g.r + half);
    d += `M${fix(inner.x)} ${fix(inner.y)}L${fix(outer.x)} ${fix(outer.y)}`;
  }
  return d === '' ? `M${fix(g.cx)} ${fix(g.cy)}` : d;
}

/**
 * Diagonal hatch lines filling a rectangle, clipped to its edges.
 * Used by the charts in the drawer and the small certainty bars.
 */
export function hatchRect(x: number, y: number, w: number, h: number, gap: number): string {
  let d = '';
  for (let k = -h + gap / 2; k < w; k += gap) {
    // Each line rises at 45° from the bottom edge; trim the part outside the box.
    const startX = Math.max(k, 0);
    const endX = Math.min(k + h, w);
    if (endX <= startX) continue;
    const startY = h - (startX - k);
    const endY = h - (endX - k);
    d += `M${(x + startX).toFixed(1)} ${(y + startY).toFixed(1)}L${(x + endX).toFixed(1)} ${(y + endY).toFixed(1)}`;
  }
  return d;
}
