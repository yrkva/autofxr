/**
 * The palette given in the brief. Prototypes that explore a different look
 * define their own tokens inside their folder and leave this untouched.
 */
export const palette = {
  background: '#0B0E13',
  card: '#131820',
  drawer: '#1B2431',
  accent: '#EA580C',
  /** Dark text for use on the orange accent (white fails contrast there). */
  onAccent: '#0B0E13',
  /** Reserved for one meaning only: "this part fits your car". */
  fit: '#34A853',
  fitSurface: 'rgba(52, 168, 83, 0.14)',
  text: '#F2F4F7',
  textMuted: '#9AA4B2',
  textFaint: '#5F6B7A',
  hairline: 'rgba(255, 255, 255, 0.08)',
} as const;
