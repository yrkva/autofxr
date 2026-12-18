import { StyleSheet, Text, View } from 'react-native';

import type { Car } from '@/data';
import { formatKm } from '@/shared/format';

import { color, font } from '../theme';

/** Whose car this is, and the mileage every estimate below is counted from. */
export function CarHeader({ car }: { car: Car }) {
  return (
    <View style={styles.row}>
      <View style={styles.column}>
        <Text style={styles.eyebrow}>Twoje auto</Text>
        <Text style={styles.name} numberOfLines={1}>
          {car.displayName}
          <Text style={styles.spec}> · {car.specLine}</Text>
        </Text>
      </View>
      <View style={[styles.column, styles.right]}>
        <Text style={styles.eyebrow}>Przebieg</Text>
        <Text style={styles.mileage}>{formatKm(car.mileageKm)}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', gap: 16 },
  column: { flexShrink: 1, gap: 3 },
  right: { flexShrink: 0, alignItems: 'flex-end' },
  eyebrow: {
    fontFamily: font.textSemi,
    fontSize: 11,
    letterSpacing: 1.4,
    textTransform: 'uppercase',
    color: color.textFaint,
  },
  name: { fontFamily: font.display, fontSize: 18, lineHeight: 24, color: color.text },
  spec: { fontFamily: font.text, fontSize: 14, color: color.textMuted },
  mileage: {
    fontFamily: font.displayMedium,
    fontSize: 16,
    lineHeight: 24,
    color: color.text,
    fontVariant: ['tabular-nums'],
  },
});
