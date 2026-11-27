import { Stack } from 'expo-router';

import { colors } from '@/theme/colors';

export const unstable_settings = {
  index: { anchor: 'index' },
  watchlist: { anchor: 'watchlist' },
  search: { anchor: 'search' },
};

const titles: Record<string, string> = { index: 'Auctions', watchlist: 'Watchlist', search: 'Search' };
const isIOS = process.env.EXPO_OS === 'ios';

/** One stack per tab; auctions and lots can be pushed from any of them. */
export default function TabStackLayout({ segment }: { segment: string }) {
  const screen = segment.match(/\((.*)\)/)?.[1] ?? 'index';
  return (
    <Stack
      screenOptions={{
        headerBackButtonDisplayMode: 'minimal',
        headerTransparent: isIOS,
        headerShadowVisible: false,
        headerLargeTitleShadowVisible: false,
        headerLargeStyle: { backgroundColor: 'transparent' },
        headerTitleStyle: { color: colors.label as string },
        headerTintColor: isIOS ? undefined : (colors.label as string),
        headerStyle: isIOS ? undefined : { backgroundColor: colors.background as string },
        contentStyle: { backgroundColor: colors.background },
      }}
    >
      <Stack.Screen name={screen} options={{ title: titles[screen], headerLargeTitleEnabled: true }} />
      <Stack.Screen name="auction/[id]/index" options={{ title: '' }} />
      <Stack.Screen name="auction/[id]/item/[lot]" options={{ title: '' }} />
    </Stack>
  );
}
