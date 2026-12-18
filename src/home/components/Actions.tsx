import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import type { Job } from '@/data';

import type { BuyCard } from '../hooks/useBuyCard';
import { color, font, radius } from '../theme';
import { BUTTON_HEIGHT, BuyButton } from './BuyButton';
import { PressableScale } from './PressableScale';

interface Props {
  job: Job;
  inBasket: boolean;
  buy: BuyCard;
  onExplain: () => void;
  onConfirmBuy: () => void;
}

/**
 * The two things a driver can do next, within reach of the thumb: ask where the
 * number comes from, or buy the parts.
 */
export function Actions({ job, inBasket, buy, onExplain, onConfirmBuy }: Props) {
  const [rowWidth, setRowWidth] = useState(0);
  const [slotWidth, setSlotWidth] = useState(0);
  const measured = rowWidth > 0 && slotWidth > 0;

  return (
    <View
      style={styles.row}
      onLayout={(event) => setRowWidth(event.nativeEvent.layout.width)}
    >
      <PressableScale
        style={[styles.button, styles.secondary]}
        onPress={onExplain}
        accessibilityRole="button"
        accessibilityLabel="Skąd ta kwota?"
        accessibilityHint="Otwiera wyjaśnienie doradcy"
      >
        <Text style={styles.secondaryLabel}>Skąd ta kwota?</Text>
      </PressableScale>

      {/* Holds the buy button's place in the row; the button itself floats above it. */}
      <View
        style={styles.slot}
        onLayout={(event) => setSlotWidth(event.nativeEvent.layout.width)}
      >
        {job.parts.length === 0 && (
          <View style={[styles.button, styles.unavailable]}>
            <Text style={styles.unavailableLabel}>Tej części jeszcze nie mamy</Text>
          </View>
        )}
      </View>

      {measured && job.parts.length > 0 && (
        <BuyButton
          job={job}
          inBasket={inBasket}
          progress={buy.progress}
          isOpen={buy.isOpen}
          rowWidth={rowWidth}
          restWidth={slotWidth}
          onOpen={buy.open}
          onConfirm={onConfirmBuy}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: 10, height: BUTTON_HEIGHT },
  button: {
    height: BUTTON_HEIGHT,
    borderRadius: radius.l,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondary: { paddingHorizontal: 18, backgroundColor: color.drawer },
  secondaryLabel: { fontFamily: font.textSemi, fontSize: 15, color: color.text },
  slot: { flex: 1 },
  unavailable: { borderWidth: 1, borderColor: color.dash, borderStyle: 'dashed' },
  unavailableLabel: { fontFamily: font.textMedium, fontSize: 13.5, color: color.textMuted },
});
