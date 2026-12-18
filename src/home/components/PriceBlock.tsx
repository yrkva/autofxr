import { StyleSheet, Text, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';

import type { PriceOption } from '@/data';
import { formatPLN, formatPLNRange } from '@/shared/format';

import { certainAmount } from '../model';
import { color, font } from '../theme';
import { CertaintyDot } from './Certainty';
import { RollingNumber } from './RollingNumber';

interface Props {
  /** Changes whenever the job or the option changes, so the small print fades in anew. */
  changeKey: string;
  option: PriceOption;
  reduceMotion: boolean;
}

/**
 * "How much": the approximate price of the selected option, its usual range,
 * and how much of it rests on numbers we know for certain.
 */
export function PriceBlock({ changeKey, option, reduceMotion }: Props) {
  const { typical, min, max } = option.total;
  const certain = certainAmount(option);
  const range = `zwykle ${formatPLNRange(min, max)}`;
  const basis = certain > 0 ? `w tym ${formatPLN(certain)} pewne` : 'całość to szacunek';

  return (
    <View
      style={styles.block}
      accessible
      accessibilityLabel={`${option.label}: około ${formatPLN(typical)}, ${range}, ${basis}.`}
    >
      <View style={styles.priceRow}>
        <Text style={styles.approx}>ok. </Text>
        <RollingNumber value={typical} textStyle={styles.digits} reduceMotion={reduceMotion} />
        <Text style={styles.unit}> zł</Text>
      </View>

      <Animated.View key={changeKey} entering={FadeIn.duration(260)} style={styles.detailRow}>
        <Text style={styles.detail}>{range}</Text>
        <Text style={styles.separator}>·</Text>
        <CertaintyDot
          certainty={certain > 0 ? 'certain' : 'estimated'}
          size={9}
          tint={color.textMuted}
        />
        <Text style={styles.detail}>{basis}</Text>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  block: { alignItems: 'center' },
  priceRow: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'center' },
  approx: { fontFamily: font.displayMedium, fontSize: 20, color: color.textMuted },
  digits: { fontFamily: font.display, fontSize: 48, letterSpacing: -1, color: color.text },
  unit: { fontFamily: font.displayMedium, fontSize: 24, color: color.textMuted },
  detailRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 2 },
  detail: {
    fontFamily: font.textMedium,
    fontSize: 13.5,
    color: color.textMuted,
    fontVariant: ['tabular-nums'],
  },
  separator: { fontFamily: font.textMedium, fontSize: 13.5, color: color.textFaint },
});
