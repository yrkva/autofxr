import { Inter_400Regular } from '@expo-google-fonts/inter/400Regular';
import { Inter_500Medium } from '@expo-google-fonts/inter/500Medium';
import { Inter_600SemiBold } from '@expo-google-fonts/inter/600SemiBold';
import { useFonts } from '@expo-google-fonts/inter/useFonts';
import { SpaceGrotesk_500Medium } from '@expo-google-fonts/space-grotesk/500Medium';
import { SpaceGrotesk_700Bold } from '@expo-google-fonts/space-grotesk/700Bold';
import { useCallback, useMemo, useState } from 'react';
import { Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, {
  Extrapolation,
  interpolate,
  useAnimatedStyle,
  useReducedMotion,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { car, getJob, getOptions, jobs, nextJob } from '@/data';
import type { OptionId } from '@/data';
import { haptic } from '@/shared/haptics';

import { Actions } from './components/Actions';
import { CarHeader } from './components/CarHeader';
import { Dial } from './components/Dial';
import { ExplainDrawer } from './components/drawer/ExplainDrawer';
import { SheetFrame } from './components/drawer/SheetFrame';
import { OptionSwitch } from './components/OptionSwitch';
import { PriceBlock } from './components/PriceBlock';
import { Timeline } from './components/Timeline';
import { useBuyCard } from './hooks/useBuyCard';
import { useSheet } from './hooks/useSheet';
import { dialFor } from './model';
import { color, radius, space } from './theme';

const DEFAULT_OPTION: OptionId = 'independent';
/** Height taken by everything on the home screen except the dial. */
const HOME_CHROME = 452;

interface Props {
  /** Start with the drawer open. Used when reviewing the screen. */
  autoOpen?: boolean;
}

/**
 * The home screen: what the car needs next, how soon, and what it will cost.
 * The dial answers "how soon", the price under it answers "how much", and the
 * timeline lets any upcoming job take the stage.
 */
export default function HomeScreen(props: Props) {
  const [fontsLoaded] = useFonts({
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
    SpaceGrotesk_500Medium,
    SpaceGrotesk_700Bold,
  });

  if (!fontsLoaded) return <View style={styles.loading} />;
  return <Screen {...props} />;
}

function Screen({ autoOpen }: Props) {
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const reduceMotion = useReducedMotion();

  const [jobId, setJobId] = useState(nextJob.id);
  const [optionId, setOptionId] = useState<OptionId>(DEFAULT_OPTION);
  const job = getJob(jobId) ?? nextJob;
  const dial = useMemo(() => dialFor(job), [job]);

  const sheetHeight = Math.round(height - insets.top - 20);
  const sheet = useSheet({ height: sheetHeight, autoOpen: Boolean(autoOpen), reduceMotion });

  const selectJob = useCallback(
    (id: string) => {
      if (id === jobId) return;
      haptic.select();
      setJobId(id);
    },
    [jobId],
  );

  const selectOption = useCallback((id: OptionId) => {
    haptic.select();
    setOptionId(id);
  }, []);

  // Jobs whose parts the driver has put in the basket.
  const [basket, setBasket] = useState<ReadonlySet<string>>(() => new Set());
  const inBasket = basket.has(job.id);
  const buy = useBuyCard(reduceMotion);
  const collapseBuy = buy.collapse;

  const confirmBuy = useCallback(() => {
    if (inBasket) {
      haptic.tap();
    } else {
      haptic.success();
    }
    setBasket((current) => {
      const next = new Set(current);
      if (inBasket) next.delete(job.id);
      else next.add(job.id);
      return next;
    });
    collapseBuy();
  }, [collapseBuy, inBasket, job.id]);

  const buyProgress = buy.progress;
  const dimStyle = useAnimatedStyle(() => ({ opacity: 0.6 * Math.min(1, buyProgress.get()) }));

  // The screen steps back a little as the sheet comes up over it.
  // Only the shared value may enter the worklet: capturing `sheet` whole would
  // freeze its gesture object, which Gesture Handler still needs to mutate.
  const sheetY = sheet.y;
  const homeStyle = useAnimatedStyle(() => {
    const y = sheetY.get();
    return {
      borderRadius: interpolate(y, [0, sheetHeight], [radius.xl, 0], Extrapolation.CLAMP),
      transform: [
        {
          scale: reduceMotion
            ? 1
            : interpolate(y, [0, sheetHeight], [0.94, 1], Extrapolation.CLAMP),
        },
      ],
    };
  });

  const room = height - insets.top - insets.bottom - HOME_CHROME;
  const dialSize = Math.round(Math.max(196, Math.min(300, width * 0.7, room / 0.92)));

  return (
    <View style={styles.root}>
      <Animated.View
        style={[
          styles.home,
          { paddingTop: insets.top + space.s, paddingBottom: insets.bottom + space.m },
          homeStyle,
        ]}
      >
        <View style={styles.padded}>
          <CarHeader car={car} />
        </View>

        <View style={styles.hero}>
          <Dial
            jobId={job.id}
            title={job.title}
            model={dial}
            size={dialSize}
            reduceMotion={reduceMotion}
          />
          <PriceBlock
            changeKey={`${job.id}:${optionId}`}
            option={job.options[optionId]}
            reduceMotion={reduceMotion}
          />
          <View style={[styles.padded, styles.switch]}>
            <OptionSwitch
              options={getOptions(job)}
              selected={optionId}
              onSelect={selectOption}
              reduceMotion={reduceMotion}
            />
          </View>
        </View>

        <Timeline
          jobs={jobs}
          selectedId={job.id}
          optionId={optionId}
          width={width}
          onSelect={selectJob}
        />

        {/* Dims the screen under the open buy card; a tap on it puts the card away. */}
        <Animated.View
          pointerEvents={buy.isOpen ? 'auto' : 'none'}
          style={[StyleSheet.absoluteFill, styles.dim, dimStyle]}
        >
          <Pressable
            style={StyleSheet.absoluteFill}
            accessibilityRole="button"
            accessibilityLabel="Zamknij listę części"
            onPress={buy.dismiss}
          />
        </Animated.View>

        <View style={styles.padded}>
          <Actions
            job={job}
            inBasket={inBasket}
            buy={buy}
            onExplain={sheet.open}
            onConfirmBuy={confirmBuy}
          />
        </View>
      </Animated.View>

      {sheet.mounted && (
        <SheetFrame sheet={sheet} height={sheetHeight}>
          <ExplainDrawer
            key={sheet.openCount}
            job={job}
            optionId={optionId}
            sheet={sheet}
            width={width}
            bottomInset={insets.bottom}
            reduceMotion={reduceMotion}
          />
        </SheetFrame>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  loading: { flex: 1, backgroundColor: color.background },
  root: { flex: 1, backgroundColor: color.scrim },
  home: {
    flex: 1,
    justifyContent: 'space-between',
    backgroundColor: color.background,
    overflow: 'hidden',
  },
  padded: { paddingHorizontal: space.xl },
  dim: { backgroundColor: color.scrim },
  hero: { alignItems: 'center' },
  switch: { alignSelf: 'stretch', marginTop: space.l },
});
