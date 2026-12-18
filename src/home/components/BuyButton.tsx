import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, {
  Extrapolation,
  interpolate,
  interpolateColor,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import type { SharedValue } from 'react-native-reanimated';

import { partsTotal } from '@/data';
import type { Job, Part } from '@/data';
import { formatPLNExact } from '@/shared/format';

import { color, font, radius, space, spring } from '../theme';
import { CertaintyTag } from './Certainty';

export const BUTTON_HEIGHT = 54;
/** How far the open card reaches past the button row on each side. */
const CARD_PAD = space.m;
const CARD_GAP = space.m;

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

interface Props {
  job: Job;
  inBasket: boolean;
  /** 0 = button, 1 = open card. */
  progress: SharedValue<number>;
  isOpen: boolean;
  /** Width of the whole action row: the open card spans it. */
  rowWidth: number;
  /** Width of the button at rest. */
  restWidth: number;
  onOpen: () => void;
  onConfirm: () => void;
}

function PartRow({ part }: { part: Part }) {
  return (
    <View style={styles.part}>
      <View style={styles.partText}>
        <Text style={styles.partName} numberOfLines={1}>
          {part.name}
        </Text>
        <Text style={styles.partMeta} numberOfLines={1}>
          {part.brand} {part.partNumber} · {part.quantityLabel}
        </Text>
      </View>
      <Text style={styles.partPrice}>{formatPLNExact(part.price)}</Text>
    </View>
  );
}

/**
 * "Kup części". Pressing it does not jump anywhere: the button itself grows
 * upwards into a small card that shows exactly what is being bought, then
 * widens into the confirm button. Confirming shrinks it back to "W koszyku".
 *
 * The card's body keeps a fixed size and position and is only revealed by the
 * growing surface, so the text never reflows mid-animation.
 */
export function BuyButton({
  job,
  inBasket,
  progress,
  isOpen,
  rowWidth,
  restWidth,
  onOpen,
  onConfirm,
}: Props) {
  const [bodyHeight, setBodyHeight] = useState(0);
  const total = formatPLNExact(partsTotal(job));
  const fitLabel = job.parts.every((part) => part.fitsCar) ? job.parts[0]?.fitLabel : undefined;
  const cardHeight = bodyHeight + CARD_PAD * 2 + CARD_GAP + BUTTON_HEIGHT;

  const pressed = useSharedValue(0);
  // 0 = orange call to action, 1 = quiet "already in the basket".
  const settled = useSharedValue(inBasket ? 1 : 0);
  useEffect(() => {
    settled.set(withTiming(inBasket ? 1 : 0, { duration: 240 }));
  }, [inBasket, settled]);

  const surfaceStyle = useAnimatedStyle(() => {
    const p = progress.get();
    return {
      right: -CARD_PAD * p,
      bottom: -CARD_PAD * p,
      width: restWidth + (rowWidth + CARD_PAD * 2 - restWidth) * p,
      height: BUTTON_HEIGHT + (cardHeight - BUTTON_HEIGHT) * p,
      borderRadius: interpolate(p, [0, 1], [radius.l, radius.xl]),
      opacity: interpolate(p, [0, 0.12], [0, 1], Extrapolation.CLAMP),
    };
  });

  const bodyStyle = useAnimatedStyle(() => {
    const p = progress.get();
    return {
      opacity: interpolate(p, [0.45, 1], [0, 1], Extrapolation.CLAMP),
      transform: [{ translateY: interpolate(p, [0, 1], [14, 0], Extrapolation.CLAMP) }],
    };
  });

  const buttonStyle = useAnimatedStyle(() => ({
    width: restWidth + (rowWidth - restWidth) * progress.get(),
    backgroundColor: interpolateColor(settled.get(), [0, 1], [color.accent, color.raised]),
    transform: [{ scale: 1 - 0.03 * pressed.get() }],
  }));

  const restLabelStyle = useAnimatedStyle(() => ({
    opacity: interpolate(progress.get(), [0, 0.4], [1, 0], Extrapolation.CLAMP),
  }));
  const confirmLabelStyle = useAnimatedStyle(() => ({
    opacity: interpolate(progress.get(), [0.5, 1], [0, 1], Extrapolation.CLAMP),
  }));

  const ink = inBasket ? color.text : color.onAccent;

  return (
    <>
      <Animated.View
        pointerEvents={isOpen ? 'auto' : 'none'}
        accessibilityViewIsModal={isOpen}
        style={[styles.surface, surfaceStyle]}
      >
        <Animated.View
          style={[styles.body, { width: rowWidth }, bodyStyle]}
          onLayout={(event) => setBodyHeight(Math.round(event.nativeEvent.layout.height))}
        >
          <View style={styles.head}>
            <Text style={styles.title}>Części do tej naprawy</Text>
            <CertaintyTag certainty="certain" />
          </View>
          <Text style={styles.source}>Ceny ze sklepu Autofixer, nie szacunek</Text>

          <View style={styles.parts}>
            {job.parts.map((part) => (
              <PartRow key={part.id} part={part} />
            ))}
          </View>

          {fitLabel !== undefined && (
            <View style={styles.fit}>
              <MaterialCommunityIcons name="check-circle" size={16} color={color.fit} />
              <Text style={styles.fitText}>{fitLabel}</Text>
            </View>
          )}
        </Animated.View>
      </Animated.View>

      <AnimatedPressable
        style={[styles.button, buttonStyle]}
        onPress={isOpen ? onConfirm : onOpen}
        onPressIn={() => pressed.set(withSpring(1, spring.press))}
        onPressOut={() => pressed.set(withSpring(0, spring.press))}
        accessibilityRole="button"
        accessibilityLabel={
          isOpen
            ? inBasket
              ? 'Usuń części z koszyka'
              : `Dodaj części do koszyka za ${total}`
            : inBasket
              ? 'Części są w koszyku. Pokaż, co jest w środku'
              : `Kup części za ${total}`
        }
      >
        <Animated.View style={[styles.label, restLabelStyle]}>
          {inBasket ? (
            <>
              <MaterialCommunityIcons name="check" size={18} color={ink} />
              <Text style={[styles.labelText, { color: ink }]}>W koszyku</Text>
            </>
          ) : (
            <>
              <Text style={[styles.labelText, { color: ink }]}>Kup części</Text>
              <View style={styles.divider} />
              <Text style={[styles.labelPrice, { color: ink }]}>{total}</Text>
            </>
          )}
        </Animated.View>
        <Animated.View style={[styles.label, StyleSheet.absoluteFill, confirmLabelStyle]}>
          <Text style={[styles.labelText, { color: ink }]}>
            {inBasket ? 'Usuń z koszyka' : 'Dodaj do koszyka'}
          </Text>
          {!inBasket && (
            <>
              <View style={styles.divider} />
              <Text style={[styles.labelPrice, { color: ink }]}>{total}</Text>
            </>
          )}
        </Animated.View>
      </AnimatedPressable>
    </>
  );
}

const styles = StyleSheet.create({
  surface: {
    position: 'absolute',
    overflow: 'hidden',
    backgroundColor: color.drawer,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: color.hairline,
  },
  body: {
    position: 'absolute',
    right: CARD_PAD,
    bottom: CARD_PAD + BUTTON_HEIGHT + CARD_GAP,
    paddingHorizontal: space.s,
    paddingTop: space.s,
  },
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space.s },
  title: { fontFamily: font.textSemi, fontSize: 17, color: color.text },
  source: { marginTop: 2, fontFamily: font.text, fontSize: 12.5, color: color.textMuted },
  parts: { marginTop: space.m },
  part: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.m,
    paddingVertical: 9,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: color.hairline,
  },
  partText: { flex: 1 },
  partName: { fontFamily: font.textMedium, fontSize: 14.5, color: color.text },
  partMeta: { marginTop: 2, fontFamily: font.text, fontSize: 12, color: color.textMuted },
  partPrice: {
    fontFamily: font.display,
    fontSize: 15,
    color: color.text,
    fontVariant: ['tabular-nums'],
  },
  fit: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    marginTop: space.xs,
    paddingVertical: 9,
    paddingHorizontal: space.m,
    borderRadius: radius.m,
    backgroundColor: color.fitSurface,
  },
  fitText: { flexShrink: 1, fontFamily: font.textMedium, fontSize: 12.5, color: color.fit },
  button: {
    position: 'absolute',
    right: 0,
    bottom: 0,
    height: BUTTON_HEIGHT,
    borderRadius: radius.l,
    overflow: 'hidden',
  },
  label: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10 },
  labelText: { fontFamily: font.textSemi, fontSize: 16 },
  labelPrice: { fontFamily: font.display, fontSize: 16, fontVariant: ['tabular-nums'] },
  divider: { width: 1, height: 16, backgroundColor: 'rgba(11, 14, 19, 0.28)' },
});
