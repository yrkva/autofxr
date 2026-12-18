import { useEffect, useMemo, useRef } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, {
  FadeInDown,
  FadeOut,
  useAnimatedProps,
  useSharedValue,
  withDelay,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import type { SharedValue } from 'react-native-reanimated';
import Svg, { Circle, Path } from 'react-native-svg';

import { CERTAINTY_LABEL } from '@/shared/explain';

import type { DialModel } from '../model';
import { color, font, spring } from '../theme';
import { CertaintyTag } from './Certainty';
import { arcPath, dialPoint, hatchPath } from './geometry';
import type { DialGeometry } from './geometry';

const AnimatedPath = Animated.createAnimatedComponent(Path);
const AnimatedCircle = Animated.createAnimatedComponent(Circle);

/** Translucent arcs stacked on each other: where more of them overlap, the fill is denser. */
const FADE_LAYERS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];
const FADE_LAYER_OPACITY = 0.24;
/** An estimated tip always dissolves over at least this much of the dial. */
const MIN_FADE = 0.1;
const HATCH_STEP_DEG = 2.6;
const SCALE_LABEL_WIDTH = 72;

/** The live numbers of the dial. Everything drawn derives from these four. */
interface DialValues {
  value: SharedValue<number>;
  bandFrom: SharedValue<number>;
  bandTo: SharedValue<number>;
  /** 0 = estimated (soft, hatched end), 1 = certain (crisp tip). */
  crisp: SharedValue<number>;
}

function fadeStart(values: DialValues): number {
  'worklet';
  const softness = 1 - values.crisp.get();
  return Math.max(0, Math.min(values.bandFrom.get(), values.value.get() - MIN_FADE * softness));
}

function useDialValues(model: DialModel, reduceMotion: boolean): DialValues {
  const certain = model.certainty === 'certain';
  const value = useSharedValue(0);
  const bandFrom = useSharedValue(0);
  const bandTo = useSharedValue(0);
  const crisp = useSharedValue(certain ? 1 : 0);
  const swept = useRef(false);

  useEffect(() => {
    const target = {
      value: model.value,
      from: certain ? model.value : model.band.from,
      to: certain ? model.value : model.band.to,
      crisp: certain ? 1 : 0,
    };

    if (reduceMotion) {
      value.set(target.value);
      bandFrom.set(target.from);
      bandTo.set(target.to);
      crisp.set(target.crisp);
    } else if (!swept.current) {
      // First appearance: the arc sweeps in from empty.
      value.set(withDelay(180, withSpring(target.value, spring.dialSweep)));
      bandFrom.set(withDelay(180, withSpring(target.from, spring.dialSweep)));
      bandTo.set(withDelay(260, withSpring(target.to, spring.dialSweep)));
      crisp.set(target.crisp);
    } else {
      // Another job: every part retargets from wherever it is right now.
      value.set(withSpring(target.value, spring.dialMorph));
      bandFrom.set(withSpring(target.from, spring.dialMorph));
      bandTo.set(withSpring(target.to, { ...spring.dialMorph, stiffness: 110 }));
      crisp.set(withTiming(target.crisp, { duration: 260 }));
    }
    swept.current = true;
  }, [bandFrom, bandTo, certain, crisp, model, reduceMotion, value]);

  return { value, bandFrom, bandTo, crisp };
}

function FadeLayer({ index, g, values }: { index: number; g: DialGeometry; values: DialValues }) {
  const animatedProps = useAnimatedProps(() => {
    const from = fadeStart(values);
    const reach = (index + 1) / FADE_LAYERS.length;
    return { d: arcPath(g, from, from + (values.value.get() - from) * reach) };
  });
  return (
    <AnimatedPath
      animatedProps={animatedProps}
      stroke={color.accent}
      strokeOpacity={FADE_LAYER_OPACITY}
      strokeWidth={g.width}
      fill="none"
    />
  );
}

/** The crisp end of a certain arc: a knob cut out of the track with a dark pip. */
function Tip({ g, values }: { g: DialGeometry; values: DialValues }) {
  const haloProps = useAnimatedProps(() => {
    const p = dialPoint(g, values.value.get());
    return { cx: p.x, cy: p.y, r: (g.width / 2 + 5) * values.crisp.get() };
  });
  const knobProps = useAnimatedProps(() => {
    const p = dialPoint(g, values.value.get());
    return { cx: p.x, cy: p.y, r: (g.width / 2 + 2) * values.crisp.get() };
  });
  const pipProps = useAnimatedProps(() => {
    const p = dialPoint(g, values.value.get());
    return { cx: p.x, cy: p.y, r: (g.width / 4.5) * values.crisp.get() };
  });
  return (
    <>
      <AnimatedCircle animatedProps={haloProps} fill={color.background} />
      <AnimatedCircle animatedProps={knobProps} fill={color.accent} />
      <AnimatedCircle animatedProps={pipProps} fill={color.onAccent} />
    </>
  );
}

interface DialProps {
  /** Identifies the job, so the words in the centre swap when it changes. */
  jobId: string;
  title: string;
  model: DialModel;
  /** Outer width of the dial in points. */
  size: number;
  reduceMotion: boolean;
}

/**
 * The hero: an open 270° arc showing how close a job is.
 * A certain date ends in a crisp knob. An estimate has no tip at all: the arc
 * thins out into a hatched zone that covers everywhere the true value may be.
 */
export function Dial({ jobId, title, model, size, reduceMotion }: DialProps) {
  const g = useMemo<DialGeometry>(() => {
    const width = Math.round(size * 0.054);
    return { cx: size / 2, cy: size / 2, r: size / 2 - width / 2 - 7, width };
  }, [size]);

  const values = useDialValues(model, reduceMotion);

  const washProps = useAnimatedProps(() => ({
    d: arcPath(g, values.bandFrom.get(), values.bandTo.get()),
  }));
  const hatchProps = useAnimatedProps(() => ({
    d: hatchPath(g, values.bandFrom.get(), values.bandTo.get(), HATCH_STEP_DEG),
  }));
  const solidProps = useAnimatedProps(() => ({ d: arcPath(g, 0, fadeStart(values)) }));

  const start = dialPoint(g, 0);
  const end = dialPoint(g, 1);
  const labelsTop = start.y + g.width / 2 + 8;
  const height = labelsTop + 16;
  const approx = model.approx ? 'około ' : '';

  return (
    <View
      style={{ width: size, height }}
      accessible
      accessibilityRole="image"
      accessibilityLabel={`${title}. ${model.eyebrow}: ${approx}${model.headline}. ${model.note}. ${CERTAINTY_LABEL[model.certainty]}.`}
    >
      <Svg width={size} height={height}>
        <Path
          d={arcPath(g, 0, 1)}
          stroke={color.track}
          strokeWidth={g.width}
          strokeLinecap="round"
          fill="none"
        />
        <AnimatedPath
          animatedProps={washProps}
          stroke={color.accentWash}
          strokeWidth={g.width}
          fill="none"
        />
        <AnimatedPath
          animatedProps={hatchProps}
          stroke={color.accentHatch}
          strokeWidth={1.5}
          strokeLinecap="round"
          fill="none"
        />
        <Circle cx={start.x} cy={start.y} r={g.width / 2} fill={color.accent} />
        <AnimatedPath
          animatedProps={solidProps}
          stroke={color.accent}
          strokeWidth={g.width}
          fill="none"
        />
        {FADE_LAYERS.map((index) => (
          <FadeLayer key={index} index={index} g={g} values={values} />
        ))}
        <Tip g={g} values={values} />
      </Svg>

      <View style={[styles.centre, { top: g.cy - 78, height: 164 }]} pointerEvents="none">
        <Animated.View
          key={jobId}
          entering={FadeInDown.duration(280)
            .delay(70)
            .withInitialValues({ transform: [{ translateY: 8 }] })}
          exiting={FadeOut.duration(110)}
          style={styles.words}
        >
          <View style={styles.tag}>
            <CertaintyTag certainty={model.certainty} />
          </View>
          <Text style={styles.eyebrow}>{model.eyebrow}</Text>
          <View style={styles.headlineRow}>
            {model.approx && <Text style={styles.approx}>ok. </Text>}
            <Text
              style={[styles.headline, model.kind === 'open' && styles.headlineLong]}
              numberOfLines={model.kind === 'open' ? 2 : 1}
              adjustsFontSizeToFit
              minimumFontScale={0.7}
            >
              {model.headline}
            </Text>
          </View>
          <Text style={styles.title} numberOfLines={1}>
            {title}
          </Text>
          <Text style={styles.note} numberOfLines={1}>
            {model.note}
          </Text>
        </Animated.View>
      </View>

      <Text style={[styles.scale, { left: start.x - SCALE_LABEL_WIDTH / 2, top: labelsTop }]}>
        {model.scale.start}
      </Text>
      <Text style={[styles.scale, { left: end.x - SCALE_LABEL_WIDTH / 2, top: labelsTop }]}>
        {model.scale.end}
      </Text>
    </View>
  );
}

/** A still, pocket-size dial for the timeline cards. Same language, fewer parts. */
export function MiniDial({ model, size = 34 }: { model: DialModel; size?: number }) {
  const g: DialGeometry = { cx: size / 2, cy: size / 2 + 1, r: size / 2 - 3, width: 4 };
  const certain = model.certainty === 'certain';
  const from = certain ? model.value : Math.min(model.band.from, model.value - MIN_FADE);
  const tip = dialPoint(g, model.value);

  return (
    <Svg width={size} height={size}>
      <Path
        d={arcPath(g, 0, 1)}
        stroke={color.track}
        strokeWidth={g.width}
        strokeLinecap="round"
        fill="none"
      />
      {!certain && (
        <Path
          d={arcPath(g, model.band.from, model.band.to)}
          stroke={color.accentHatch}
          strokeWidth={g.width}
          strokeDasharray={[1.5, 2.5]}
          fill="none"
        />
      )}
      <Path
        d={arcPath(g, 0, from)}
        stroke={color.accent}
        strokeWidth={g.width}
        strokeLinecap={certain ? 'round' : 'butt'}
        fill="none"
      />
      {!certain &&
        [1, 2, 3].map((step) => (
          <Path
            key={step}
            d={arcPath(g, from, from + ((model.value - from) * step) / 3)}
            stroke={color.accent}
            strokeOpacity={0.3}
            strokeWidth={g.width}
            fill="none"
          />
        ))}
      {certain && <Circle cx={tip.x} cy={tip.y} r={1.2} fill={color.onAccent} />}
    </Svg>
  );
}

const styles = StyleSheet.create({
  centre: { position: 'absolute', left: 0, right: 0 },
  words: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center' },
  tag: { marginBottom: 10 },
  eyebrow: {
    fontFamily: font.textSemi,
    fontSize: 11,
    letterSpacing: 1.4,
    textTransform: 'uppercase',
    color: color.textFaint,
  },
  headlineRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'center',
    maxWidth: '68%',
    marginTop: 2,
  },
  approx: { fontFamily: font.displayMedium, fontSize: 17, color: color.textMuted },
  headline: {
    flexShrink: 1,
    fontFamily: font.display,
    fontSize: 34,
    lineHeight: 40,
    letterSpacing: -0.6,
    color: color.text,
    textAlign: 'center',
    fontVariant: ['tabular-nums'],
  },
  headlineLong: { fontSize: 21, lineHeight: 26, letterSpacing: -0.2 },
  title: {
    marginTop: 4,
    maxWidth: '72%',
    fontFamily: font.textSemi,
    fontSize: 15,
    color: color.text,
  },
  note: {
    marginTop: 3,
    maxWidth: '70%',
    fontFamily: font.text,
    fontSize: 12.5,
    color: color.textMuted,
  },
  scale: {
    position: 'absolute',
    width: SCALE_LABEL_WIDTH,
    textAlign: 'center',
    fontFamily: font.textMedium,
    fontSize: 11.5,
    color: color.textFaint,
  },
});
