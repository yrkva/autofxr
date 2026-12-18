import { palette } from '@/shared/theme';

/**
 * The client's palette, plus the few derived tones this screen needs.
 * One visual rule runs through everything: solid means certain,
 * hatched / dashed / hollow means estimated.
 */
export const color = {
  ...palette,
  /** A step above `drawer`: the selected segment and pressed surfaces. */
  raised: '#243040',
  /** The empty part of the dial. */
  track: 'rgba(255, 255, 255, 0.07)',
  /** Quiet fill for the zone an estimate may fall in. */
  accentWash: 'rgba(234, 88, 12, 0.16)',
  /** Hatch lines drawn over the wash. */
  accentHatch: 'rgba(234, 88, 12, 0.62)',
  /** A panel set into the drawer, e.g. the chart. */
  inset: '#222C3A',
  dash: 'rgba(255, 255, 255, 0.22)',
  scrim: '#000000',
} as const;

/** Static font files: the weight is chosen by family name, never by `fontWeight`. */
export const font = {
  display: 'SpaceGrotesk_700Bold',
  displayMedium: 'SpaceGrotesk_500Medium',
  text: 'Inter_400Regular',
  textMedium: 'Inter_500Medium',
  textSemi: 'Inter_600SemiBold',
} as const;

export const space = { xs: 4, s: 8, m: 12, l: 16, xl: 20, xxl: 24 } as const;

export const radius = { s: 10, m: 14, l: 20, xl: 28, pill: 999 } as const;

export const spring = {
  sheetOpen: { mass: 1, stiffness: 320, damping: 28 },
  sheetSettle: { mass: 1, stiffness: 320, damping: 32 },
  sheetClose: { mass: 1, stiffness: 320, damping: 36, overshootClamping: true },
  /** First sweep of the dial: slow enough to read, with a small overshoot. */
  dialSweep: { mass: 1, stiffness: 70, damping: 14 },
  /** Dial morph between jobs: quick, lands with a slight overshoot. */
  dialMorph: { mass: 1, stiffness: 150, damping: 17 },
  press: { mass: 0.6, stiffness: 420, damping: 26 },
  /** Buy button growing into its card: lively, with a touch of overshoot. */
  cardOpen: { mass: 1, stiffness: 300, damping: 25 },
  /** Card shrinking back into the button: quick and without a bounce. */
  cardClose: { mass: 1, stiffness: 340, damping: 34, overshootClamping: true },
  thumb: { mass: 1, stiffness: 380, damping: 30 },
  digit: { mass: 1, stiffness: 230, damping: 24 },
} as const;

export const NBSP = ' ';
