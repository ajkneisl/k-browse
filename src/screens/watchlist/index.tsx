import { useState } from 'react';
import { SectionList, Text } from 'react-native';

import { icons } from '@/components/icon';
import { LotRow } from '@/components/lot-views';
import { MessageView } from '@/components/state-views';
import type { LotSummary } from '@/kbid';
import { useNow } from '@/lib/use-now';
import { useWatchlist, watchlist } from '@/lib/watchlist';
import { colors } from '@/theme/colors';

const mark = process.env.EXPO_OS === 'ios' ? 'star' : 'bookmark';

/** Watched lots, open ones first (closing soonest), refreshed on pull. */
export function WatchlistScreen() {
  const items = useWatchlist();
  const [refreshing, setRefreshing] = useState(false);

  const now = useNow();
  const isClosed = (l: LotSummary) => l.isClosed || (l.closesAt !== undefined && l.closesAt < now - 60_000);
  const open = items.filter((l) => !isClosed(l)).sort((a, b) => (a.closesAt ?? Infinity) - (b.closesAt ?? Infinity));
  const closed = items.filter(isClosed);
  const sections = [
    { title: 'Open', data: open },
    { title: 'Closed', data: closed },
  ].filter((s) => s.data.length > 0);

  const refresh = async () => {
    setRefreshing(true);
    try {
      await watchlist.refresh();
    } finally {
      setRefreshing(false);
    }
  };

  return (
    <SectionList
      sections={sections}
      keyExtractor={(l) => String(l.id)}
      renderItem={({ item }) => <LotRow lot={item} showAuction />}
      renderSectionHeader={({ section }) => (
        <Text style={{ fontSize: 13, fontWeight: '600', color: colors.secondaryLabel, paddingTop: 8 }}>
          {section.title} · {section.data.length}
        </Text>
      )}
      stickySectionHeadersEnabled={false}
      contentInsetAdjustmentBehavior="automatic"
      contentContainerStyle={{ padding: 16, gap: 8, flexGrow: 1 }}
      refreshing={refreshing}
      onRefresh={items.length > 0 ? refresh : undefined}
      ListEmptyComponent={
        <MessageView
          icon={icons.watch}
          title="No Watched Lots"
          message={`Tap the ${mark} on any lot to keep an eye on its bid and closing time.`}
        />
      }
      ListFooterComponent={
        items.length > 0 ? (
          <Text style={{ fontSize: 12, color: colors.tertiaryLabel, textAlign: 'center', paddingTop: 12 }}>
            Pull to refresh bids. Tap a lot’s {mark} to remove it.
          </Text>
        ) : undefined
      }
    />
  );
}
