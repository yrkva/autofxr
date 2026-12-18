import { memo, useEffect } from 'react';
import type { ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import type { StyleProp, TextStyle } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

import type { ComposedClaim } from '@/shared/explain';

import { color, font } from '../../theme';
import { CertaintyTag } from '../Certainty';

/** A run of words inside the whole answer: where it starts in the stream. */
export interface StreamBlock {
  words: string[];
  start: number;
}

/** How many of this block's words the stream has reached. */
export function revealedIn(block: StreamBlock, count: number): number {
  return Math.min(block.words.length, Math.max(0, count - block.start));
}

interface StreamTextProps {
  block: StreamBlock;
  revealed: number;
  style: StyleProp<TextStyle>;
}

/**
 * The full text is laid out from the first frame; words not yet "spoken" are
 * transparent, so nothing below ever jumps while the answer arrives.
 */
export function StreamText({ block, revealed, style }: StreamTextProps) {
  return (
    <Text style={style} accessibilityLabel={block.words.join('')}>
      {block.words.slice(0, revealed).join('')}
      <Text style={styles.unspoken}>{block.words.slice(revealed).join('')}</Text>
    </Text>
  );
}

/** Fades its children in once, when `shown` turns true. Keeps their space reserved. */
function Appear({ shown, children }: { shown: boolean; children: ReactNode }) {
  const opacity = useSharedValue(shown ? 1 : 0);
  useEffect(() => {
    opacity.set(withTiming(shown ? 1 : 0, { duration: 220 }));
  }, [opacity, shown]);
  const style = useAnimatedStyle(() => ({ opacity: opacity.get() }));
  return <Animated.View style={[styles.appear, style]}>{children}</Animated.View>;
}

interface ClaimRowProps {
  claim: ComposedClaim;
  block: StreamBlock;
  revealed: number;
}

/**
 * One claim: its certainty mark arrives with its first word, its source with the last.
 * Memoised, so a streamed word re-renders only the claim it lands in.
 */
export const ClaimRow = memo(function ClaimRow({ claim, block, revealed }: ClaimRowProps) {
  return (
    <View style={styles.claim}>
      <Appear shown={revealed > 0}>
        <CertaintyTag certainty={claim.certainty} />
      </Appear>
      <StreamText block={block} revealed={revealed} style={styles.claimText} />
      <Appear shown={revealed >= block.words.length}>
        <Text style={styles.source}>Źródło: {claim.source}</Text>
      </Appear>
    </View>
  );
});

const styles = StyleSheet.create({
  unspoken: { color: 'transparent' },
  appear: { alignItems: 'flex-start' },
  claim: { gap: 6 },
  claimText: { fontFamily: font.text, fontSize: 15, lineHeight: 22, color: color.text },
  source: { fontFamily: font.text, fontSize: 12, lineHeight: 16, color: color.textMuted },
});
