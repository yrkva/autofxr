import { useCallback, useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, {
  useAnimatedReaction,
  useAnimatedRef,
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import type { Job, OptionId } from '@/data';
import { CERTAINTY_LABEL } from '@/shared/explain';
import { formatPLN } from '@/shared/format';

import { axisLabel, dialFor } from '../model';
import { color, font, radius, space } from '../theme';
import { CertaintyDot } from './Certainty';
import { MiniDial } from './Dial';
import { PressableScale } from './PressableScale';

const SIDE = space.xl;
const GAP = 10;
const AXIS_HEIGHT = 30;

interface CardProps {
  job: Job;
  optionId: OptionId;
  selected: boolean;
  first: boolean;
  width: number;
  onPress: () => void;
}

/** One job on the axis: its mark and date above, its card below. */
function JobCard({ job, optionId, selected, first, width, onPress }: CardProps) {
  const label = axisLabel(job);
  const price = formatPLN(job.options[optionId].total.typical);

  const lift = useSharedValue(selected ? 1 : 0);
  useEffect(() => {
    lift.set(withTiming(selected ? 1 : 0, { duration: 200 }));
  }, [lift, selected]);
  const liftStyle = useAnimatedStyle(() => ({ opacity: lift.get() }));

  return (
    <View style={{ width, marginRight: GAP }}>
      <View style={styles.axisCell}>
        {first ? <Text style={[styles.onAxis, styles.now]}>teraz</Text> : <View style={styles.lead} />}
        <View style={styles.onAxis}>
          <CertaintyDot
            certainty={job.due.certainty}
            size={12}
            tint={selected ? color.accent : color.textMuted}
          />
        </View>
        <Text style={[styles.onAxis, styles.when, selected && styles.whenSelected]} numberOfLines={1}>
          {label}
        </Text>
      </View>

      <PressableScale
        style={styles.card}
        onPress={onPress}
        accessibilityRole="button"
        accessibilityState={{ selected }}
        accessibilityLabel={`${job.title}, ${label}, około ${price}. Termin: ${CERTAINTY_LABEL[job.due.certainty]}.`}
      >
        <Animated.View style={[StyleSheet.absoluteFill, styles.cardSelected, liftStyle]} />
        <Text style={styles.title} numberOfLines={1}>
          {job.title}
        </Text>
        <Text style={styles.subtitle} numberOfLines={1}>
          {job.subtitle}
        </Text>
        <View style={styles.cardFoot}>
          <Text style={styles.price}>
            <Text style={styles.priceApprox}>ok. </Text>
            {price}
          </Text>
          <MiniDial model={dialFor(job)} size={30} />
        </View>
      </PressableScale>
    </View>
  );
}

interface Props {
  jobs: Job[];
  selectedId: string;
  optionId: OptionId;
  /** Width of the screen: the row bleeds to both edges. */
  width: number;
  onSelect: (id: string) => void;
}

/**
 * "When": every upcoming job in order of urgency, on one thin time axis.
 * Snapping to a card, or tapping it, makes that job the hero above.
 */
export function Timeline({ jobs, selectedId, optionId, width, onSelect }: Props) {
  const cardWidth = Math.min(224, Math.round(width * 0.55));
  const step = cardWidth + GAP;
  const lastIndex = jobs.length - 1;

  const scrollRef = useAnimatedRef<Animated.ScrollView>();
  const scrollX = useSharedValue(0);
  // True while the finger (or its momentum) moves the row. A tap scrolls the row
  // too, but must not select the cards it passes on the way.
  const userDriven = useSharedValue(false);

  const selectIndex = useCallback(
    (index: number) => onSelect(jobs[index].id),
    [jobs, onSelect],
  );

  const onScroll = useAnimatedScrollHandler({
    onBeginDrag: () => {
      userDriven.set(true);
    },
    onScroll: (event) => {
      scrollX.set(event.contentOffset.x);
    },
  });

  useAnimatedReaction(
    () => Math.min(lastIndex, Math.max(0, Math.round(scrollX.get() / step))),
    (index, previous) => {
      if (previous !== null && index !== previous && userDriven.get()) {
        scheduleOnRN(selectIndex, index);
      }
    },
  );

  const press = (job: Job, index: number) => {
    userDriven.set(false);
    scrollRef.current?.scrollTo({ x: index * step, animated: true });
    onSelect(job.id);
  };

  return (
    <Animated.ScrollView
      ref={scrollRef}
      horizontal
      showsHorizontalScrollIndicator={false}
      decelerationRate="fast"
      snapToOffsets={jobs.map((_, index) => index * step)}
      snapToEnd={false}
      scrollEventThrottle={16}
      onScroll={onScroll}
      style={styles.scroll}
      // Room after the last card, so it can snap to the same place as the first.
      contentContainerStyle={{ paddingLeft: SIDE, paddingRight: width - SIDE - cardWidth - GAP }}
      accessibilityLabel="Kolejne naprawy na osi czasu"
    >
      <View style={styles.axisLine} />
      {jobs.map((job, index) => (
        <JobCard
          key={job.id}
          job={job}
          optionId={optionId}
          selected={job.id === selectedId}
          first={index === 0}
          width={cardWidth}
          onPress={() => press(job, index)}
        />
      ))}
    </Animated.ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: { flexGrow: 0 },
  axisLine: {
    position: 'absolute',
    left: SIDE,
    right: 0,
    top: AXIS_HEIGHT / 2 - 1,
    height: 1,
    backgroundColor: color.hairline,
  },
  axisCell: { height: AXIS_HEIGHT, flexDirection: 'row', alignItems: 'center', paddingBottom: 2 },
  // Everything sitting on the axis carries the screen colour, so the line pauses behind it.
  onAxis: { backgroundColor: color.background },
  lead: { width: 14 },
  now: {
    marginRight: 14,
    paddingRight: 6,
    fontFamily: font.textMedium,
    fontSize: 12,
    color: color.textFaint,
  },
  when: {
    flexShrink: 1,
    paddingLeft: 6,
    paddingRight: 8,
    fontFamily: font.textMedium,
    fontSize: 12.5,
    color: color.textMuted,
    fontVariant: ['tabular-nums'],
  },
  whenSelected: { color: color.text },
  card: {
    padding: 14,
    borderRadius: radius.l,
    backgroundColor: color.card,
    overflow: 'hidden',
  },
  cardSelected: { backgroundColor: color.drawer },
  title: { fontFamily: font.textSemi, fontSize: 15, lineHeight: 20, color: color.text },
  subtitle: { fontFamily: font.text, fontSize: 13, lineHeight: 18, color: color.textMuted },
  cardFoot: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    marginTop: 6,
  },
  price: {
    fontFamily: font.displayMedium,
    fontSize: 17,
    color: color.text,
    fontVariant: ['tabular-nums'],
  },
  priceApprox: { fontSize: 13, color: color.textMuted },
});
