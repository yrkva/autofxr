import { useLocalSearchParams } from 'expo-router';

import HomeScreen from '@/home/HomeScreen';

/** The app's only route. `?open=1` starts with the drawer open (handy for review). */
export default function Home() {
  const { open } = useLocalSearchParams<{ open?: string }>();
  return <HomeScreen autoOpen={open === '1'} />;
}
