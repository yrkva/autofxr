import { useCallback, useEffect, useState } from 'react';
import { BackHandler } from 'react-native';
import { useSharedValue, withSpring, withTiming } from 'react-native-reanimated';

import { haptic } from '@/shared/haptics';

import { spring } from '../theme';

/**
 * The buy button that grows into a small card and shrinks back.
 * `progress` runs from 0 (a button) to 1 (the open card) and drives every
 * size, fade and the dimming behind it.
 */
export function useBuyCard(reduceMotion: boolean) {
  const progress = useSharedValue(0);
  const [isOpen, setIsOpen] = useState(false);

  const move = useCallback(
    (open: boolean) => {
      setIsOpen(open);
      const target = open ? 1 : 0;
      progress.set(
        reduceMotion
          ? withTiming(target, { duration: 160 })
          : withSpring(target, open ? spring.cardOpen : spring.cardClose),
      );
    },
    [progress, reduceMotion],
  );

  const open = useCallback(() => {
    haptic.tap();
    move(true);
  }, [move]);

  /** Dismissed without a decision: a tap outside or the back button. */
  const dismiss = useCallback(() => {
    haptic.close();
    move(false);
  }, [move]);

  /** Shrinks back after a decision; the caller plays the haptic for it. */
  const collapse = useCallback(() => move(false), [move]);

  useEffect(() => {
    if (!isOpen) return;
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      dismiss();
      return true;
    });
    return () => subscription.remove();
  }, [dismiss, isOpen]);

  return { progress, isOpen, open, dismiss, collapse };
}

export type BuyCard = ReturnType<typeof useBuyCard>;
