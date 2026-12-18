import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';

import type { Certainty } from '@/data';
import { CERTAINTY_LABEL } from '@/shared/explain';

import { color, font, radius } from '../theme';

interface DotProps {
  certainty: Certainty;
  size?: number;
  tint?: string;
}

/** Solid dot for a certain fact, dashed hollow ring for an estimate. */
export function CertaintyDot({ certainty, size = 10, tint = color.text }: DotProps) {
  const centre = size / 2;
  return (
    <Svg width={size} height={size}>
      {certainty === 'certain' ? (
        <Circle cx={centre} cy={centre} r={centre - 1} fill={tint} />
      ) : (
        <Circle
          cx={centre}
          cy={centre}
          r={centre - 1}
          fill="none"
          stroke={tint}
          strokeWidth={1.5}
          strokeDasharray={[2.2, 1.8]}
        />
      )}
    </Svg>
  );
}

/** The "Pewne" / "Szacunek" label that marks every claim on this screen. */
export function CertaintyTag({ certainty }: { certainty: Certainty }) {
  const certain = certainty === 'certain';
  return (
    <View style={[styles.tag, certain ? styles.tagCertain : styles.tagEstimated]}>
      <CertaintyDot certainty={certainty} size={9} tint={certain ? color.text : color.textMuted} />
      <Text style={[styles.label, !certain && styles.labelEstimated]}>
        {CERTAINTY_LABEL[certainty]}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  tag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    height: 22,
    paddingHorizontal: 8,
    borderRadius: radius.pill,
    borderWidth: 1,
  },
  tagCertain: { backgroundColor: 'rgba(255, 255, 255, 0.1)', borderColor: 'transparent' },
  tagEstimated: { borderColor: color.dash, borderStyle: 'dashed' },
  label: { fontFamily: font.textSemi, fontSize: 11.5, letterSpacing: 0.2, color: color.text },
  labelEstimated: { color: color.textMuted },
});
