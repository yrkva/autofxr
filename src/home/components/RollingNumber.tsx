import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import type { TextStyle } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSpring,
  withTiming,
} from 'react-native-reanimated';

import { spring } from '../theme';

const MAX_DIGITS = 5;
const DIGIT_STACK = '0\n1\n2\n3\n4\n5\n6\n7\n8\n9';

interface SlotProps {
  /** The digit to show, or null when the number is too short to reach this slot. */
  digit: number | null;
  /** Slots further from the right roll a touch later, like an odometer. */
  order: number;
  width: number;
  height: number;
  textStyle: TextStyle;
  reduceMotion: boolean;
}

/** One column of 0–9 that slides to its digit. Only transforms and width animate. */
function DigitSlot({ digit, order, width, height, textStyle, reduceMotion }: SlotProps) {
  const position = useSharedValue(digit ?? 0);
  const shown = useSharedValue(digit === null ? 0 : 1);

  useEffect(() => {
    const present = digit === null ? 0 : 1;
    if (reduceMotion) {
      if (digit !== null) position.set(digit);
      shown.set(present);
      return;
    }
    if (digit !== null) position.set(withDelay(order * 35, withSpring(digit, spring.digit)));
    shown.set(withTiming(present, { duration: 220 }));
  }, [digit, order, position, reduceMotion, shown]);

  const boxStyle = useAnimatedStyle(() => ({ width: width * shown.get(), opacity: shown.get() }));
  const stackStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: -position.get() * height }],
  }));

  return (
    <Animated.View style={[styles.slot, { height }, boxStyle]}>
      {/* Explicit height: left to itself the text is measured against the one-line slot and truncated. */}
      <Animated.View style={[{ width, height: height * 10 }, stackStyle]}>
        <Text style={[textStyle, styles.stack, { width, height: height * 10, lineHeight: height }]}>
          {DIGIT_STACK}
        </Text>
      </Animated.View>
    </Animated.View>
  );
}

/** The gap that separates thousands ("1 950"). It opens only when there are thousands. */
function ThousandsGap({ open, width, reduceMotion }: { open: boolean; width: number; reduceMotion: boolean }) {
  const shown = useSharedValue(open ? 1 : 0);
  useEffect(() => {
    shown.set(reduceMotion ? (open ? 1 : 0) : withTiming(open ? 1 : 0, { duration: 220 }));
  }, [open, reduceMotion, shown]);
  const style = useAnimatedStyle(() => ({ width: width * shown.get() }));
  return <Animated.View style={style} />;
}

interface Props {
  value: number;
  /** Must set fontFamily and fontSize; lineHeight is derived. */
  textStyle: TextStyle & { fontSize: number };
  reduceMotion: boolean;
}

/**
 * A whole number whose digits roll to the new value, grouped the Polish way.
 * Decorative only: the parent provides the accessibility label.
 */
export function RollingNumber({ value, textStyle, reduceMotion }: Props) {
  const height = Math.round(textStyle.fontSize * 1.12);
  // Tabular figures share one width; measure it once from a hidden "0".
  const [digitWidth, setDigitWidth] = useState(Math.ceil(textStyle.fontSize * 0.62));

  const digits = String(Math.max(0, Math.round(value))).slice(-MAX_DIGITS);
  const slots = Array.from({ length: MAX_DIGITS }, (_, index) => {
    const fromRight = MAX_DIGITS - 1 - index;
    const char = digits[digits.length - 1 - fromRight];
    return { fromRight, digit: char === undefined ? null : Number(char) };
  });

  return (
    <View style={styles.row} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
      <Text
        style={[textStyle, styles.probe]}
        onLayout={(event) => setDigitWidth(Math.ceil(event.nativeEvent.layout.width))}
      >
        0
      </Text>
      {slots.map(({ fromRight, digit }) => (
        <View key={fromRight} style={styles.row}>
          <DigitSlot
            digit={digit}
            order={fromRight}
            width={digitWidth}
            height={height}
            textStyle={textStyle}
            reduceMotion={reduceMotion}
          />
          {fromRight === 3 && (
            <ThousandsGap
              open={digits.length > 3}
              width={Math.round(textStyle.fontSize * 0.2)}
              reduceMotion={reduceMotion}
            />
          )}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row' },
  slot: { overflow: 'hidden' },
  stack: { textAlign: 'center', fontVariant: ['tabular-nums'] },
  probe: { position: 'absolute', opacity: 0, fontVariant: ['tabular-nums'] },
});
