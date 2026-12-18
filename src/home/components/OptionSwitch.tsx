import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';

import type { OptionId, PriceOption } from '@/data';

import { color, font, radius, spring } from '../theme';

const PADDING = 4;

interface Props {
  options: PriceOption[];
  selected: OptionId;
  onSelect: (id: OptionId) => void;
  reduceMotion: boolean;
}

/** Compact segmented control for the three ways of getting the job done. */
export function OptionSwitch({ options, selected, onSelect, reduceMotion }: Props) {
  const [trackWidth, setTrackWidth] = useState(0);
  const segment = trackWidth > 0 ? (trackWidth - PADDING * 2) / options.length : 0;
  const index = Math.max(0, options.findIndex((option) => option.id === selected));

  const position = useSharedValue(index);
  useEffect(() => {
    position.set(reduceMotion ? index : withSpring(index, spring.thumb));
  }, [index, position, reduceMotion]);

  const thumbStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: position.get() * segment }],
  }));

  return (
    <View
      style={styles.track}
      accessibilityRole="tablist"
      onLayout={(event) => setTrackWidth(event.nativeEvent.layout.width)}
    >
      {segment > 0 && <Animated.View style={[styles.thumb, { width: segment }, thumbStyle]} />}
      {options.map((option) => {
        const active = option.id === selected;
        return (
          <Pressable
            key={option.id}
            style={styles.segment}
            hitSlop={{ top: 6, bottom: 6 }}
            accessibilityRole="tab"
            accessibilityState={{ selected: active }}
            accessibilityLabel={option.label}
            accessibilityHint={option.summary}
            onPress={() => {
              if (!active) onSelect(option.id);
            }}
          >
            <Text style={[styles.label, active && styles.labelActive]} numberOfLines={1}>
              {option.shortLabel}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  track: {
    flexDirection: 'row',
    padding: PADDING,
    borderRadius: radius.m,
    backgroundColor: color.card,
  },
  thumb: {
    position: 'absolute',
    top: PADDING,
    bottom: PADDING,
    left: PADDING,
    borderRadius: radius.s,
    backgroundColor: color.raised,
  },
  segment: { flex: 1, height: 40, alignItems: 'center', justifyContent: 'center' },
  label: { fontFamily: font.textMedium, fontSize: 14, color: color.textMuted },
  labelActive: { fontFamily: font.textSemi, color: color.text },
});
