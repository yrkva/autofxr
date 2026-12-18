import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { GestureDetector } from 'react-native-gesture-handler';
import Animated, { Extrapolation, interpolate, useAnimatedStyle } from 'react-native-reanimated';

import type { Sheet } from '../../hooks/useSheet';
import { color, radius } from '../../theme';

/** Extra sheet below the screen edge, so the opening overshoot never shows a gap. */
const OVERSHOOT_PAD = 120;

interface Props {
  sheet: Sheet;
  height: number;
  children: ReactNode;
}

/** The moving parts of the drawer: the dimming backdrop and the draggable surface. */
export function SheetFrame({ sheet, height, children }: Props) {
  const { y, pan, close } = sheet;

  const backdropStyle = useAnimatedStyle(() => ({
    opacity: interpolate(y.get(), [0, height], [0.62, 0], Extrapolation.CLAMP),
  }));
  const sheetStyle = useAnimatedStyle(() => ({ transform: [{ translateY: y.get() }] }));

  return (
    <>
      <Animated.View style={[StyleSheet.absoluteFill, styles.backdrop, backdropStyle]}>
        <Pressable
          style={StyleSheet.absoluteFill}
          accessibilityRole="button"
          accessibilityLabel="Zamknij wyjaśnienie"
          onPress={close}
        />
      </Animated.View>

      <GestureDetector gesture={pan}>
        <Animated.View
          accessibilityViewIsModal
          style={[styles.sheet, { height: height + OVERSHOOT_PAD }, sheetStyle]}
        >
          <View style={{ height }}>
            <View style={styles.grabber} />
            {children}
          </View>
        </Animated.View>
      </GestureDetector>
    </>
  );
}

const styles = StyleSheet.create({
  backdrop: { backgroundColor: color.scrim },
  sheet: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: -OVERSHOOT_PAD,
    backgroundColor: color.drawer,
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
  },
  grabber: {
    alignSelf: 'center',
    width: 40,
    height: 5,
    borderRadius: 3,
    marginTop: 9,
    backgroundColor: 'rgba(255, 255, 255, 0.22)',
  },
});
