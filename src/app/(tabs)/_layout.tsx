import { NativeTabs } from 'expo-router/native-tabs';

import { useWatchlist } from '@/lib/watchlist';

export default function TabLayout() {
  const watchCount = useWatchlist().filter((l) => !l.isClosed).length;
  return (
    <NativeTabs minimizeBehavior="onScrollDown">
      <NativeTabs.Trigger name="(index)">
        <NativeTabs.Trigger.Icon sf="building.columns" md="gavel" />
        <NativeTabs.Trigger.Label>Auctions</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="(watchlist)">
        <NativeTabs.Trigger.Icon sf={{ default: 'star', selected: 'star.fill' }} md="bookmarks" />
        <NativeTabs.Trigger.Label>Watchlist</NativeTabs.Trigger.Label>
        {watchCount > 0 ? <NativeTabs.Trigger.Badge>{String(watchCount)}</NativeTabs.Trigger.Badge> : null}
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="(search)" role="search">
        <NativeTabs.Trigger.Icon sf="magnifyingglass" md="search" />
        <NativeTabs.Trigger.Label>Search</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>
    </NativeTabs>
  );
}
