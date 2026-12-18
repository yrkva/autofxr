import * as Haptics from 'expo-haptics';
import { Platform } from 'react-native';

/**
 * Named haptic moments, so screens say what happened ("drawer opened")
 * rather than which motor pattern to play.
 *
 * These are plain JS functions. From a worklet call them through
 * `scheduleOnRN(haptic.open)` (react-native-worklets).
 * Haptics are silent in the iOS Simulator and Android emulators.
 */
const android = Platform.OS === 'android';

export type HapticName = 'tap' | 'open' | 'close' | 'select' | 'done' | 'success';

// Fire and forget: a failed haptic must never break an interaction.
function play(pattern: Promise<void>) {
  pattern.catch(() => {});
}

function moment(ios: () => Promise<void>, androidType: Haptics.AndroidHaptics) {
  return () => play(android ? Haptics.performAndroidHapticsAsync(androidType) : ios());
}

export const haptic: Record<HapticName, () => void> = {
  /** A light press on a button or card. */
  tap: moment(
    () => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light),
    Haptics.AndroidHaptics.Context_Click,
  ),
  /** The drawer starts opening. */
  open: moment(
    () => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium),
    Haptics.AndroidHaptics.Gesture_Start,
  ),
  /** The drawer or a card is dismissed. */
  close: moment(
    () => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Soft),
    Haptics.AndroidHaptics.Gesture_End,
  ),
  /** A discrete choice changed: segmented control, timeline card, dismiss threshold. */
  select: moment(() => Haptics.selectionAsync(), Haptics.AndroidHaptics.Segment_Tick),
  /** A longer piece of work finished, e.g. the answer finished streaming. */
  done: moment(
    () => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Soft),
    Haptics.AndroidHaptics.Confirm,
  ),
  /** The driver confirmed something that matters, e.g. parts went into the basket. */
  success: moment(
    () => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success),
    Haptics.AndroidHaptics.Confirm,
  ),
};
