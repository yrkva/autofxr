import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { memo, useEffect, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { ScrollView } from 'react-native-gesture-handler';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';

import { advisor } from '@/data';
import type { Job, OptionId, PriceOption } from '@/data';
import { composeExplanation } from '@/shared/explain';
import { formatPLN, formatPLNRange } from '@/shared/format';
import { haptic } from '@/shared/haptics';
import { splitWords, useWordStream } from '@/shared/useWordStream';
import type { WordStream } from '@/shared/useWordStream';

import type { Sheet } from '../../hooks/useSheet';
import { color, font, radius, space } from '../../theme';
import { PressableScale } from '../PressableScale';
import { CostSplit } from './CostSplit';
import { ClaimRow, revealedIn, StreamText } from './StreamedAnswer';
import type { StreamBlock } from './StreamedAnswer';
import { WearChart } from './WearChart';

const PHOTOS = {
  brakes: require('../../../../assets/images/brake-disc.jpg'),
  car: require('../../../../assets/images/mazda3.jpg'),
};

/** The brake close-up for anything about brakes, the car itself for the rest. */
function photoFor(job: Job) {
  return job.icon === 'brakes' || job.icon === 'fluid' ? PHOTOS.brakes : PHOTOS.car;
}

const STATUS_LABEL: Record<WordStream['status'], string> = {
  thinking: 'sprawdza liczby…',
  streaming: 'pisze…',
  done: advisor.role,
};

/** Entrance of one section: a short rise and fade, later for sections further down. */
function Rise({ order, reduceMotion, children }: { order: number; reduceMotion: boolean; children: ReactNode }) {
  const arrived = useSharedValue(0);
  useEffect(() => {
    arrived.set(
      withDelay(80 + order * 40, withTiming(1, { duration: 260, easing: Easing.out(Easing.cubic) })),
    );
  }, [arrived, order]);
  const style = useAnimatedStyle(() => ({
    opacity: arrived.get(),
    transform: [{ translateY: reduceMotion ? 0 : (1 - arrived.get()) * 12 }],
  }));
  return <Animated.View style={style}>{children}</Animated.View>;
}

/** A dot that breathes while the advisor is still working on the answer. */
function BusyDot() {
  const pulse = useSharedValue(0.3);
  useEffect(() => {
    pulse.set(withRepeat(withTiming(1, { duration: 520 }), -1, true));
  }, [pulse]);
  const style = useAnimatedStyle(() => ({ opacity: pulse.get() }));
  return <Animated.View style={[styles.busyDot, style]} />;
}

function AdvisorHeader({ status, onClose }: { status: WordStream['status']; onClose: () => void }) {
  return (
    <View style={styles.header}>
      <View style={styles.avatar}>
        <Text style={styles.avatarLetter}>{advisor.name.charAt(0)}</Text>
      </View>
      <View style={styles.headerText}>
        <View style={styles.nameRow}>
          <Text style={styles.name}>{advisor.name}</Text>
          <View style={styles.badge}>
            <Text style={styles.badgeText}>{advisor.badge}</Text>
          </View>
        </View>
        <View style={styles.statusRow}>
          {status !== 'done' && <BusyDot />}
          <Text style={styles.status}>{STATUS_LABEL[status]}</Text>
        </View>
      </View>
      <PressableScale
        style={styles.close}
        pressedScale={0.9}
        hitSlop={6}
        onPress={onClose}
        accessibilityRole="button"
        accessibilityLabel="Zamknij"
      >
        <MaterialCommunityIcons name="close" size={20} color={color.textMuted} />
      </PressableScale>
    </View>
  );
}

interface SubjectProps {
  job: Job;
  option: PriceOption;
}

/** The photo with what this answer is about written across it. */
const Banner = memo(function Banner({ job, option }: SubjectProps) {
  return (
    <View style={styles.banner}>
      <Image
        source={photoFor(job)}
        style={StyleSheet.absoluteFill}
        contentFit="cover"
        accessibilityLabel={job.subtitle}
      />
      <LinearGradient
        colors={['rgba(11, 14, 19, 0.15)', 'rgba(11, 14, 19, 0.88)']}
        style={StyleSheet.absoluteFill}
      />
      <View style={styles.bannerText}>
        <View style={styles.bannerLeft}>
          <Text style={styles.bannerTitle} numberOfLines={1}>
            {job.title}
          </Text>
          <Text style={styles.bannerSub} numberOfLines={1}>
            {option.label}
          </Text>
        </View>
        <View style={styles.bannerRight}>
          <Text style={styles.bannerTitle}>ok. {formatPLN(option.total.typical)}</Text>
          <Text style={styles.bannerSub}>{formatPLNRange(option.total.min, option.total.max)}</Text>
        </View>
      </View>
    </View>
  );
});

interface Props {
  job: Job;
  optionId: OptionId;
  sheet: Sheet;
  /** Width of the sheet, for sizing the chart. */
  width: number;
  bottomInset: number;
  reduceMotion: boolean;
}

/**
 * What the drawer says about one job and one option. Mounted anew on every
 * open, so the wording, the stream and the entrance all start over.
 */
export function ExplainDrawer({ job, optionId, sheet, width, bottomInset, reduceMotion }: Props) {
  const option = job.options[optionId];
  // Composed once per mount: the wording is random and must not change mid-read.
  const [explanation] = useState(() => composeExplanation(job, optionId));

  const blocks = useMemo(() => {
    const texts = [explanation.intro, ...explanation.claims.map((claim) => claim.text), explanation.closer];
    return texts.reduce<StreamBlock[]>((list, text) => {
      const previous = list[list.length - 1];
      const start = previous ? previous.start + previous.words.length : 0;
      return [...list, { words: splitWords(text), start }];
    }, []);
  }, [explanation]);
  const allWords = useMemo(() => blocks.flatMap((block) => block.words), [blocks]);

  const stream = useWordStream(allWords, job.id, {
    thinkingMs: 700,
    wordMs: 28,
    enabled: !reduceMotion,
    onDone: haptic.done,
  });

  const introBlock = blocks[0];
  const closerBlock = blocks[blocks.length - 1];
  const chartWidth = width - space.xl * 2 - 32;

  return (
    <>
      <AdvisorHeader status={stream.status} onClose={sheet.close} />

      <ScrollView
        simultaneousWith={sheet.pan}
        scrollEnabled={!sheet.contentLocked}
        bounces={false}
        overScrollMode="never"
        showsVerticalScrollIndicator={false}
        scrollEventThrottle={16}
        onScroll={(event) => sheet.scrollY.set(event.nativeEvent.contentOffset.y)}
        contentContainerStyle={[styles.body, { paddingBottom: bottomInset + space.xxl }]}
      >
        <Rise order={0} reduceMotion={reduceMotion}>
          <Banner job={job} option={option} />
        </Rise>

        <Rise order={1} reduceMotion={reduceMotion}>
          <StreamText
            block={introBlock}
            revealed={revealedIn(introBlock, stream.count)}
            style={styles.intro}
          />
        </Rise>

        <Rise order={2} reduceMotion={reduceMotion}>
          {job.wear ? (
            <WearChart wear={job.wear} width={chartWidth} delay={320} reduceMotion={reduceMotion} />
          ) : (
            <CostSplit option={option} delay={320} reduceMotion={reduceMotion} />
          )}
        </Rise>

        <Rise order={3} reduceMotion={reduceMotion}>
          <View style={styles.claims}>
            {explanation.claims.map((claim, index) => {
              const block = blocks[index + 1];
              return (
                <ClaimRow
                  key={claim.id}
                  claim={claim}
                  block={block}
                  revealed={revealedIn(block, stream.count)}
                />
              );
            })}
            <StreamText
              block={closerBlock}
              revealed={revealedIn(closerBlock, stream.count)}
              style={styles.closer}
            />
          </View>
          <View style={styles.disclaimer}>
            <MaterialCommunityIcons name="information-outline" size={14} color={color.textMuted} />
            <Text style={styles.disclaimerText}>{advisor.disclaimer}</Text>
          </View>
        </Rise>
      </ScrollView>
    </>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: space.xl,
    paddingTop: 12,
    paddingBottom: 14,
  },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: color.accentWash,
  },
  avatarLetter: { fontFamily: font.display, fontSize: 19, color: color.accent },
  headerText: { flex: 1, gap: 2 },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  name: { fontFamily: font.display, fontSize: 18, color: color.text },
  badge: {
    paddingHorizontal: 6,
    height: 18,
    borderRadius: 6,
    justifyContent: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
  },
  badgeText: { fontFamily: font.textSemi, fontSize: 10.5, letterSpacing: 0.6, color: color.textMuted },
  statusRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  busyDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: color.accent },
  status: { fontFamily: font.text, fontSize: 13, color: color.textMuted },
  close: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.07)',
  },
  body: { paddingHorizontal: space.xl, gap: space.l },
  banner: { height: 132, borderRadius: radius.l, overflow: 'hidden', justifyContent: 'flex-end' },
  bannerText: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    gap: 12,
    padding: 14,
  },
  bannerLeft: { flexShrink: 1, gap: 1 },
  bannerRight: { alignItems: 'flex-end', gap: 1 },
  bannerTitle: {
    fontFamily: font.display,
    fontSize: 18,
    color: color.text,
    fontVariant: ['tabular-nums'],
  },
  bannerSub: {
    fontFamily: font.textMedium,
    fontSize: 12.5,
    color: 'rgba(242, 244, 247, 0.78)',
    fontVariant: ['tabular-nums'],
  },
  intro: { fontFamily: font.textMedium, fontSize: 16, lineHeight: 24, color: color.text },
  claims: { gap: 18 },
  closer: { fontFamily: font.text, fontSize: 15, lineHeight: 22, color: color.textMuted },
  disclaimer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: space.xl,
    paddingTop: space.l,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: color.hairline,
  },
  disclaimerText: { flexShrink: 1, fontFamily: font.text, fontSize: 12, lineHeight: 16, color: color.textMuted },
});
