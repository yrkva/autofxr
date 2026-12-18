import { useCallback, useEffect, useState } from 'react';
import { BackHandler } from 'react-native';
import { usePanGesture } from 'react-native-gesture-handler';
import {
  cancelAnimation,
  useAnimatedReaction,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { haptic } from '@/shared/haptics';

import { spring } from '../theme';

/** Height of the grabber and advisor header: touches here always move the sheet. */
export const SHEET_HANDLE_ZONE = 84;
/** Share of the sheet's height past which letting go closes it. */
const DISMISS_AT = 0.3;

/** iOS-style resistance when dragging past the open position. */
function rubberBand(distance: number, dimension: number) {
  'worklet';
  return (distance * dimension * 0.55) / (dimension + 0.55 * distance);
}

interface Options {
  height: number;
  autoOpen: boolean;
  reduceMotion: boolean;
}

/**
 * One tall bottom sheet. Its position is a single shared value (0 = open,
 * `height` = closed) that the sheet, the backdrop and the screen behind all follow.
 *
 * The sheet holds a scroll view. The pan runs alongside the scroll gesture and
 * only moves the sheet when the content is at its top, or the touch began on the handle.
 */
export function useSheet({ height, autoOpen, reduceMotion }: Options) {
  const y = useSharedValue(height);
  /** Scroll offset of the content inside the sheet. */
  const scrollY = useSharedValue(0);
  const dragStart = useSharedValue(0);
  /** Finger travel already spent on scrolling the content, not on moving the sheet. */
  const spentOnScroll = useSharedValue(0);
  const dragging = useSharedValue(false);
  const onHandle = useSharedValue(false);
  /** Set while the sheet is on its way out, so a stray touch cannot bring it back. */
  const closing = useSharedValue(false);

  const [mounted, setMounted] = useState(autoOpen);
  const [openCount, setOpenCount] = useState(0);
  // While the sheet is being dragged away the content must not scroll under the finger.
  const [contentLocked, setContentLocked] = useState(false);

  const onClosed = useCallback(() => setMounted(false), []);

  const open = useCallback(() => {
    haptic.open();
    setMounted(true);
    setOpenCount((count) => count + 1);
    scrollY.set(0);
    closing.set(false);
    y.set(reduceMotion ? withTiming(0, { duration: 180 }) : withSpring(0, spring.sheetOpen));
  }, [closing, reduceMotion, scrollY, y]);

  const close = useCallback(() => {
    haptic.close();
    closing.set(true);
    const done = (finished?: boolean) => {
      'worklet';
      if (finished) scheduleOnRN(onClosed);
    };
    y.set(
      reduceMotion
        ? withTiming(height, { duration: 180 }, done)
        : withSpring(height, spring.sheetClose, done),
    );
  }, [closing, height, onClosed, reduceMotion, y]);

  // Review mode. The router may also flip `autoOpen` on a screen that is already
  // mounted (same route, new query), so mounting follows the prop during render
  // and the effect only moves the sheet.
  const [followedAutoOpen, setFollowedAutoOpen] = useState(autoOpen);
  if (autoOpen !== followedAutoOpen) {
    setFollowedAutoOpen(autoOpen);
    setMounted(autoOpen);
    if (autoOpen) setOpenCount((count) => count + 1);
  }
  useEffect(() => {
    if (!autoOpen) return;
    closing.set(false);
    y.set(withSpring(0, spring.sheetOpen));
  }, [autoOpen, closing, y]);

  // While the sheet is away, keep its resting place in step with the screen size.
  useEffect(() => {
    if (!mounted) y.set(height);
  }, [height, mounted, y]);

  useEffect(() => {
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      if (!mounted) return false;
      close();
      return true;
    });
    return () => subscription.remove();
  }, [close, mounted]);

  // One tick when the finger crosses the point of no return, in either direction.
  useAnimatedReaction(
    () => y.get() > height * DISMISS_AT,
    (isPast, wasPast) => {
      if (dragging.get() && wasPast !== null && isPast !== wasPast) {
        scheduleOnRN(haptic.select);
      }
    },
  );

  useAnimatedReaction(
    () => dragging.get() && y.get() > 1,
    (locked, wasLocked) => {
      if (wasLocked !== null && locked !== wasLocked) scheduleOnRN(setContentLocked, locked);
    },
  );

  const pan = usePanGesture({
    activeOffsetY: [-8, 8],
    failOffsetX: [-24, 24],
    onBegin: (event) => {
      // Catch the sheet mid-flight so it can be grabbed while still moving.
      cancelAnimation(y);
      onHandle.set(event.y < SHEET_HANDLE_ZONE);
    },
    onActivate: () => {
      dragging.set(true);
      closing.set(false);
      dragStart.set(y.get());
      spentOnScroll.set(0);
    },
    onUpdate: (event) => {
      if (!onHandle.get() && scrollY.get() > 0 && y.get() <= 0) {
        // The content is scrolled: this movement belongs to the scroll view.
        spentOnScroll.set(event.translationY);
        return;
      }
      const raw = dragStart.get() + event.translationY - spentOnScroll.get();
      if (raw >= 0) {
        y.set(raw);
      } else {
        // Pulling up: the handle resists, the content simply scrolls.
        y.set(onHandle.get() ? -rubberBand(-raw, height) : 0);
      }
    },
    onDeactivate: (event) => {
      const position = y.get();
      // Where the sheet would coast to at this speed decides open vs closed.
      const projected = position + event.velocityY * 0.2;
      if (position > 0 && projected > height * DISMISS_AT) {
        closing.set(true);
        scheduleOnRN(haptic.close);
        y.set(
          withSpring(height, { ...spring.sheetClose, velocity: event.velocityY }, (finished) => {
            if (finished) scheduleOnRN(onClosed);
          }),
        );
      } else if (position !== 0) {
        y.set(withSpring(0, { ...spring.sheetSettle, velocity: event.velocityY }));
      }
    },
    onFinalize: () => {
      // A touch that never became a drag still cancelled the animation: send the
      // sheet on to wherever it was heading.
      if (!dragging.get() && y.get() !== 0 && y.get() < height) {
        if (closing.get()) {
          y.set(
            withSpring(height, spring.sheetClose, (finished) => {
              if (finished) scheduleOnRN(onClosed);
            }),
          );
        } else {
          y.set(withSpring(0, spring.sheetSettle));
        }
      }
      dragging.set(false);
    },
  });

  return { y, scrollY, pan, mounted, openCount, contentLocked, open, close };
}

export type Sheet = ReturnType<typeof useSheet>;
