import { useQuery } from '@tanstack/react-query';
import { Stack } from 'expo-router';
import { useState } from 'react';
import { FlatList, Text } from 'react-native';

import { HeaderToolbar } from '@/components/header-toolbar';
import { icons } from '@/components/icon';
import { ErrorView, LoadingView, MessageView } from '@/components/state-views';
import { AUCTION_REGIONS, type AuctionRegion, type AuctionSummary, kbid } from '@/kbid';
import { usePersistedState } from '@/lib/storage';
import { colors } from '@/theme/colors';

import { AuctionCard } from './auction-card';

type Sort = 'closing' | 'items' | 'name';
const SORTS: { value: Sort; title: string }[] = [
  { value: 'closing', title: 'Closing Soonest' },
  { value: 'items', title: 'Most Lots' },
  { value: 'name', title: 'Name' },
];

function sorted(auctions: AuctionSummary[], sort: Sort) {
  const list = [...auctions];
  if (sort === 'closing') list.sort((a, b) => (a.closesAt ?? Infinity) - (b.closesAt ?? Infinity));
  if (sort === 'items') list.sort((a, b) => (b.itemCount ?? 0) - (a.itemCount ?? 0));
  if (sort === 'name') list.sort((a, b) => a.title.localeCompare(b.title));
  return list;
}

export function AuctionsScreen() {
  const [region, setRegion] = usePersistedState<AuctionRegion>('auctionRegion', '');
  const [sort, setSort] = usePersistedState<Sort>('auctionSort', 'closing');
  const [filter, setFilter] = useState('');

  const query = useQuery({
    queryKey: ['auctions', region],
    queryFn: ({ signal }) => kbid.auctions(region, signal),
  });

  const needle = filter.trim().toLowerCase();
  const auctions = sorted(query.data ?? [], sort).filter(
    (a) =>
      !needle ||
      a.title.toLowerCase().includes(needle) ||
      a.auctioneer?.toLowerCase().includes(needle) ||
      a.location?.toLowerCase().includes(needle) ||
      a.categories?.toLowerCase().includes(needle),
  );
  const regionName = AUCTION_REGIONS.find((r) => r.slug === region)?.name ?? 'All Active';

  return (
    <>
      <FlatList
        data={auctions}
        keyExtractor={(a) => String(a.id)}
        renderItem={({ item }) => <AuctionCard auction={item} />}
        contentInsetAdjustmentBehavior="automatic"
        keyboardDismissMode="on-drag"
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ padding: 16, gap: 14, flexGrow: 1 }}
        refreshing={query.isRefetching}
        onRefresh={() => void query.refetch()}
        ListHeaderComponent={
          query.data ? (
            <Text style={{ fontSize: 13, color: colors.secondaryLabel }}>
              {regionName} · {auctions.length} {auctions.length === 1 ? 'auction' : 'auctions'}
            </Text>
          ) : undefined
        }
        ListEmptyComponent={
          query.isPending ? (
            <LoadingView />
          ) : query.isError ? (
            <ErrorView error={query.error} onRetry={() => query.refetch()} />
          ) : needle ? (
            <MessageView icon={icons.search} title="No Matches" message={`No auctions match “${filter.trim()}”.`} />
          ) : (
            <MessageView icon={icons.gavel} title="No Auctions" message={`Nothing is listed for ${regionName} right now.`} />
          )
        }
      />
      <Stack.SearchBar placeholder="Filter auctions" onChangeText={(e) => setFilter(e.nativeEvent.text)} hideWhenScrolling />
      <HeaderToolbar
        items={[
          {
            type: 'menu',
            key: 'region',
            label: 'Region',
            icon: icons.region,
            sections: [
              {
                actions: AUCTION_REGIONS.map((r) => ({
                  title: r.name,
                  checked: r.slug === region,
                  onPress: () => setRegion(r.slug),
                })),
              },
            ],
          },
          {
            type: 'menu',
            key: 'sort',
            label: 'Sort',
            icon: icons.sort,
            sections: [
              {
                title: 'Sort By',
                actions: SORTS.map((s) => ({ title: s.title, checked: s.value === sort, onPress: () => setSort(s.value) })),
              },
            ],
          },
        ]}
      />
    </>
  );
}
