import { memo, useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';

import type { CostLine, PriceOption } from '@/data';
import { formatPLN } from '@/shared/format';

import { color, font, radius } from '../../theme';
import { CertaintyTag } from '../Certainty';
import { hatchRect } from '../geometry';

const BAR_HEIGHT = 16;
// Wider than any phone: the segment clips it to its own width.
const HATCH = hatchRect(0, 0, 640, BAR_HEIGHT, 7);

function amountLabel(line: CostLine): string {
  const amount = formatPLN(line.amount.typical);
  return line.certainty === 'certain' ? amount : `ok. ${amount}`;
}

interface Props {
  option: PriceOption;
  /** When the bar starts to fill, in ms after mount. */
  delay: number;
  reduceMotion: boolean;
}

/**
 * Parts against labour for jobs with no wear to plot.
 * A solid segment is a catalogue price, a hatched one is an estimate.
 */
export const CostSplit = memo(function CostSplit({ option, delay, reduceMotion }: Props) {
  const filled = useSharedValue(reduceMotion ? 1 : 0);
  useEffect(() => {
    if (reduceMotion) return;
    filled.set(withDelay(delay, withTiming(1, { duration: 800, easing: Easing.out(Easing.cubic) })));
  }, [delay, filled, reduceMotion]);

  // The bar is drawn whole and uncovered from the left, so the hatching never stretches.
  const coverStyle = useAnimatedStyle(() => ({ left: `${filled.get() * 100}%` }));

  return (
    <View style={styles.card}>
      <Text style={styles.title}>Z czego składa się ta kwota</Text>

      <View
        style={styles.bar}
        accessible
        accessibilityRole="image"
        accessibilityLabel={option.lines
          .map((line) => `${line.label}: ${amountLabel(line)}`)
          .join(', ')}
      >
        {option.lines.map((line) => (
          <View
            key={line.id}
            style={[
              styles.segment,
              { flex: line.amount.typical },
              line.certainty === 'certain' ? styles.segmentCertain : styles.segmentEstimated,
            ]}
          >
            {line.certainty === 'estimated' && (
              <Svg width="100%" height={BAR_HEIGHT}>
                <Path d={HATCH} stroke={color.accentHatch} strokeWidth={1.2} />
              </Svg>
            )}
          </View>
        ))}
        <Animated.View style={[styles.cover, coverStyle]} />
      </View>

      {option.lines.map((line) => (
        <View key={line.id} style={styles.row}>
          <View style={styles.rowText}>
            <Text style={styles.label}>{line.label}</Text>
            <Text style={styles.detail}>{line.detail}</Text>
          </View>
          <View style={styles.rowAmount}>
            <Text style={styles.amount}>{amountLabel(line)}</Text>
            <CertaintyTag certainty={line.certainty} />
          </View>
        </View>
      ))}
    </View>
  );
});

const styles = StyleSheet.create({
  card: { padding: 16, borderRadius: radius.l, backgroundColor: color.inset, gap: 14 },
  title: { fontFamily: font.textSemi, fontSize: 14, color: color.text },
  bar: {
    flexDirection: 'row',
    gap: 3,
    height: BAR_HEIGHT,
    borderRadius: BAR_HEIGHT / 2,
    overflow: 'hidden',
  },
  segment: { height: BAR_HEIGHT, overflow: 'hidden' },
  segmentCertain: { backgroundColor: color.accent },
  segmentEstimated: { backgroundColor: color.accentWash },
  cover: { position: 'absolute', top: 0, bottom: 0, right: 0, backgroundColor: color.inset },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  rowText: { flexShrink: 1, gap: 2 },
  label: { fontFamily: font.textSemi, fontSize: 14, color: color.text },
  detail: { fontFamily: font.text, fontSize: 12.5, lineHeight: 17, color: color.textMuted },
  rowAmount: { alignItems: 'flex-end', gap: 5 },
  amount: {
    fontFamily: font.displayMedium,
    fontSize: 16,
    color: color.text,
    fontVariant: ['tabular-nums'],
  },
});
