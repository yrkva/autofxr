import { memo, useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, {
  Easing,
  interpolate,
  useAnimatedProps,
  useSharedValue,
  withDelay,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Circle, Line, Path, Rect } from 'react-native-svg';

import type { Wear } from '@/data';
import { formatKm, formatNumber } from '@/shared/format';

import { formatThousands } from '../../model';
import { color, font, radius } from '../../theme';
import { CertaintyTag } from '../Certainty';
import { hatchRect } from '../geometry';

const AnimatedPath = Animated.createAnimatedComponent(Path);
const AnimatedRect = Animated.createAnimatedComponent(Rect);
const AnimatedCircle = Animated.createAnimatedComponent(Circle);

const HEIGHT = 150;
const PLOT_TOP = 28;
const PLOT_BOTTOM = HEIGHT - 22;
const PLOT_HEIGHT = PLOT_BOTTOM - PLOT_TOP;

interface Props {
  wear: Wear;
  /** Inner width available for the plot. */
  width: number;
  /** When the drawing starts, in ms after mount. */
  delay: number;
  reduceMotion: boolean;
}

/**
 * Wear against kilometres since the last change. The kilometres driven are a
 * fact, so that line is solid up to today. Where the part gives up is not:
 * the hatched band is the whole range in which it usually does.
 */
export const WearChart = memo(function WearChart({ wear, width, delay, reduceMotion }: Props) {
  const { min, max } = wear.typicalLifeKm;
  const x = (km: number) => (km / max) * (width - 1);
  const y = (percent: number) => PLOT_BOTTOM - (percent / 100) * PLOT_HEIGHT;

  const today = { x: x(wear.kmSinceLast), y: y(wear.usedPercent) };
  const bandX = x(min);
  const bandWidth = x(max) - bandX;
  const lineLength = Math.hypot(today.x, PLOT_BOTTOM - today.y);

  const drawn = useSharedValue(reduceMotion ? 1 : 0);
  const marker = useSharedValue(reduceMotion ? 1 : 0);
  useEffect(() => {
    if (reduceMotion) return;
    drawn.set(withDelay(delay, withTiming(1, { duration: 900, easing: Easing.out(Easing.cubic) })));
    marker.set(withDelay(delay + 720, withSpring(1, { mass: 1, stiffness: 260, damping: 16 })));
  }, [delay, drawn, marker, reduceMotion]);

  const bandProps = useAnimatedProps(() => ({
    opacity: interpolate(drawn.get(), [0, 0.45], [0, 1], 'clamp'),
  }));
  const hatchProps = useAnimatedProps(() => ({
    opacity: interpolate(drawn.get(), [0, 0.45], [0, 1], 'clamp'),
  }));
  const areaProps = useAnimatedProps(() => ({
    opacity: interpolate(drawn.get(), [0.3, 1], [0, 1], 'clamp'),
  }));
  const lineProps = useAnimatedProps(() => ({
    strokeDashoffset: lineLength * (1 - drawn.get()),
  }));
  const aheadProps = useAnimatedProps(() => ({
    opacity: interpolate(drawn.get(), [0.85, 1], [0, 1], 'clamp'),
  }));
  const dotProps = useAnimatedProps(() => ({ r: 5.5 * marker.get() }));
  const dropProps = useAnimatedProps(() => ({ opacity: Math.min(1, marker.get()) }));

  const lifeRange = `${formatNumber(min)}–${formatKm(max)}`;

  return (
    <View
      style={styles.card}
      accessible
      accessibilityRole="image"
      accessibilityLabel={`Wykres zużycia. Od ostatniej wymiany ${formatKm(wear.kmSinceLast)}, zużycie około ${wear.usedPercent} procent. Zwykle wystarcza na ${lifeRange}.`}
    >
      <View style={styles.head}>
        <Text style={styles.title}>Zużycie od ostatniej wymiany</Text>
        <CertaintyTag certainty={wear.certainty} />
      </View>

      <View style={{ width, height: HEIGHT }}>
        <Svg width={width} height={HEIGHT}>
          <AnimatedRect
            animatedProps={bandProps}
            x={bandX}
            y={PLOT_TOP}
            width={bandWidth}
            height={PLOT_HEIGHT}
            fill={color.accentWash}
          />
          <AnimatedPath
            animatedProps={hatchProps}
            d={hatchRect(bandX, PLOT_TOP, bandWidth, PLOT_HEIGHT, 9)}
            stroke={color.accent}
            strokeOpacity={0.42}
            strokeWidth={1}
          />
          <Line
            x1={0}
            y1={PLOT_TOP}
            x2={width}
            y2={PLOT_TOP}
            stroke={color.dash}
            strokeWidth={1}
            strokeDasharray={[2, 4]}
          />
          <Line x1={0} y1={PLOT_BOTTOM} x2={width} y2={PLOT_BOTTOM} stroke={color.dash} strokeWidth={1} />

          <AnimatedPath
            animatedProps={areaProps}
            d={`M0 ${PLOT_BOTTOM}L${today.x} ${today.y}L${today.x} ${PLOT_BOTTOM}Z`}
            fill={color.accent}
            fillOpacity={0.2}
          />
          <AnimatedPath
            animatedProps={aheadProps}
            d={`M${today.x} ${today.y}L${x(max)} ${y(100)}`}
            stroke={color.accent}
            strokeWidth={2}
            strokeDasharray={[2, 5]}
            strokeLinecap="round"
          />
          <AnimatedPath
            animatedProps={lineProps}
            d={`M0 ${PLOT_BOTTOM}L${today.x} ${today.y}`}
            stroke={color.accent}
            strokeWidth={3}
            strokeLinecap="round"
            strokeDasharray={[lineLength, lineLength]}
          />

          <AnimatedPath
            animatedProps={dropProps}
            d={`M${today.x} ${today.y}L${today.x} ${PLOT_BOTTOM}`}
            stroke={color.text}
            strokeOpacity={0.5}
            strokeWidth={1}
            strokeDasharray={[2, 3]}
          />
          <AnimatedCircle
            animatedProps={dotProps}
            cx={today.x}
            cy={today.y}
            fill={color.text}
            stroke={color.inset}
            strokeWidth={2.5}
          />
        </Svg>

        <Text style={[styles.axis, styles.worn]}>zużyte</Text>
        <View style={[styles.callout, { right: width - today.x + 12, top: today.y - 30 }]}>
          <Text style={styles.calloutText}>dziś · {formatKm(wear.kmSinceLast)}</Text>
        </View>
        <Text style={[styles.axis, styles.tick, { left: 0 }]}>0 km</Text>
        <Text style={[styles.axis, styles.tick, styles.tickCentred, { left: bandX - 40 }]}>
          {formatThousands(min)}
        </Text>
        <Text style={[styles.axis, styles.tick, { right: 0 }]}>{formatThousands(max)} km</Text>
      </View>

      <View style={styles.legend}>
        <View style={styles.legendRow}>
          <View style={styles.swatchLine} />
          <Text style={styles.legendText}>Tyle przejechało Twoje auto. To wiemy na pewno.</Text>
        </View>
        <View style={styles.legendRow}>
          <Svg width={18} height={10}>
            <Rect width={18} height={10} rx={2} fill={color.accentWash} />
            <Path d={hatchRect(0, 0, 18, 10, 5)} stroke={color.accentHatch} strokeWidth={1} />
          </Svg>
          <Text style={styles.legendText}>Tu zwykle się kończy: {lifeRange}. To szacunek.</Text>
        </View>
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  card: { padding: 16, borderRadius: radius.l, backgroundColor: color.inset, gap: 10 },
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  title: { flexShrink: 1, fontFamily: font.textSemi, fontSize: 14, color: color.text },
  axis: {
    position: 'absolute',
    fontFamily: font.textMedium,
    fontSize: 11,
    color: color.textMuted,
    fontVariant: ['tabular-nums'],
  },
  worn: { left: 0, top: PLOT_TOP - 17 },
  tick: { top: PLOT_BOTTOM + 6 },
  tickCentred: { width: 80, textAlign: 'center' },
  callout: {
    position: 'absolute',
    height: 22,
    paddingHorizontal: 8,
    borderRadius: radius.pill,
    justifyContent: 'center',
    backgroundColor: color.background,
  },
  calloutText: {
    fontFamily: font.textSemi,
    fontSize: 11.5,
    color: color.text,
    fontVariant: ['tabular-nums'],
  },
  legend: { gap: 6 },
  legendRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  swatchLine: { width: 18, height: 3, borderRadius: 2, backgroundColor: color.accent },
  legendText: { flexShrink: 1, fontFamily: font.text, fontSize: 12.5, lineHeight: 17, color: color.textMuted },
});
