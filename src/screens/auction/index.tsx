import { useInfiniteQuery } from '@tanstack/react-query';
import { Stack } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import { FlatList, Pressable, Text, View } from 'react-native';

import { CountdownText } from '@/components/countdown-text';
import { HeaderToolbar, type ToolbarItem } from '@/components/header-toolbar';
import { Icon, type IconName, icons } from '@/components/icon';
import { type LotLayout, LotCard, LotGridTile, LotRow } from '@/components/lot-views';
import { InfoLink } from '@/components/disclosure';
import { ErrorView, ListFooter, LoadingView, MessageView } from '@/components/state-views';
import { type AuctionHeader, BASE_URL, kbid, type LotCategory, type LotSummary } from '@/kbid';
import { call, openInBrowser, openMaps, share } from '@/lib/links';
import { usePersistedState } from '@/lib/storage';
import { colors } from '@/theme/colors';

const LAYOUTS: { value: LotLayout; title: string; icon: IconName }[] = [
  { value: 'list', title: 'List', icon: icons.list },
  { value: 'cards', title: 'Large Cards', icon: icons.cards },
  { value: 'grid', title: 'Grid', icon: icons.grid },
];

export function AuctionScreen({ auctionId, initialTitle }: { auctionId: number; initialTitle?: string }) {
  const [layout, setLayout] = usePersistedState<LotLayout>('lotLayout', 'list');
  const [categoryId, setCategoryId] = useState<number | undefined>();
  // The unfiltered category list, kept while a filter is applied (filtered pages list fewer).
  const [categories, setCategories] = useState<LotCategory[]>([]);
  const url = `${BASE_URL}/auction/${auctionId}`;

  const query = useInfiniteQuery({
    queryKey: ['lots', auctionId, categoryId ?? null],
    queryFn: ({ pageParam, signal }) => kbid.lots(auctionId, pageParam, categoryId, signal),
    initialPageParam: 1,
    getNextPageParam: (last) => (last.hasNextPage && last.lots.length > 0 ? last.page + 1 : undefined),
  });

  const firstPage = query.data?.pages[0];
  const header = firstPage?.header;
  if (categoryId === undefined && header?.categories.length && header.categories !== categories) {
    setCategories(header.categories);
  }

  const seen = new Set<number>();
  const lots: LotSummary[] = [];
  for (const page of query.data?.pages ?? []) {
    for (const lot of page.lots) {
      if (!seen.has(lot.id)) {
        seen.add(lot.id);
        lots.push(lot);
      }
    }
  }
  const loadedPages = query.data?.pages.length ?? 0;
  const totalPages = firstPage?.totalPages;

  // Keep the lot at the top in view when switching layouts.
  const listRef = useRef<FlatList<LotSummary>>(null);
  const topIndex = useRef(0);
  const onViewableItemsChanged = useCallback(({ viewableItems }: { viewableItems: { index?: number | null }[] }) => {
    const first = viewableItems.find((v) => v.index != null);
    if (first?.index != null) topIndex.current = first.index;
  }, []);
  const switchLayout = (next: LotLayout) => {
    const lotIndex = layout === 'grid' ? topIndex.current * 2 : topIndex.current;
    setLayout(next);
    const index = next === 'grid' ? Math.floor(lotIndex / 2) : lotIndex;
    if (index > 0) setTimeout(() => listRef.current?.scrollToIndex({ index, animated: false }), 50);
  };

  const loadMore = () => {
    if (query.hasNextPage && !query.isFetchingNextPage && !query.isError) query.fetchNextPage();
  };

  const toolbar: ToolbarItem[] = [
    {
      type: 'menu',
      key: 'layout',
      label: 'Layout',
      icon: LAYOUTS.find((l) => l.value === layout)!.icon,
      sections: [
        {
          title: 'View As',
          actions: LAYOUTS.map((l) => ({ title: l.title, icon: l.icon, checked: l.value === layout, onPress: () => switchLayout(l.value) })),
        },
      ],
    },
    ...(categories.length > 1
      ? [
          {
            type: 'menu',
            key: 'category',
            label: 'Category',
            icon: categoryId === undefined ? icons.filter : icons.filterOn,
            sections: [
              { actions: [{ title: 'All Lots', checked: categoryId === undefined, onPress: () => setCategoryId(undefined) }] },
              {
                title: 'Categories',
                actions: categories.map((c) => ({
                  title: c.count !== undefined ? `${c.name} (${c.count})` : c.name,
                  checked: c.id === categoryId,
                  onPress: () => setCategoryId(c.id),
                })),
              },
            ],
          } satisfies ToolbarItem,
        ]
      : []),
    {
      type: 'menu',
      key: 'more',
      label: 'More',
      icon: icons.more,
      sections: [
        {
          actions: [
            { title: 'Share', icon: icons.share, onPress: () => share(url, header?.title ?? initialTitle) },
            { title: 'Open on K-BID', icon: icons.safari, onPress: () => openInBrowser(url) },
          ],
        },
      ],
    },
  ];

  const isGrid = layout === 'grid';
  return (
    <>
      <FlatList
        // Column count can't change on a mounted FlatList.
        key={isGrid ? 'grid' : 'single'}
        ref={listRef}
        data={lots}
        keyExtractor={(l) => String(l.id)}
        numColumns={isGrid ? 2 : 1}
        columnWrapperStyle={isGrid ? { gap: 12 } : undefined}
        renderItem={({ item }) =>
          layout === 'cards' ? <LotCard lot={item} /> : isGrid ? <LotGridTile lot={item} /> : <LotRow lot={item} />
        }
        contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={{ padding: 16, gap: layout === 'list' ? 8 : isGrid ? 18 : 16, flexGrow: 1 }}
        onViewableItemsChanged={onViewableItemsChanged}
        viewabilityConfig={{ itemVisiblePercentThreshold: 50 }}
        onScrollToIndexFailed={(info) => {
          listRef.current?.scrollToOffset({ offset: info.averageItemLength * info.index, animated: false });
          setTimeout(() => listRef.current?.scrollToIndex({ index: info.index, animated: false }), 100);
        }}
        onEndReached={loadMore}
        onEndReachedThreshold={1.5}
        refreshing={query.isRefetching && !query.isFetchingNextPage}
        onRefresh={() => void query.refetch()}
        ListHeaderComponent={
          header ? (
            <View style={{ gap: 14 }}>
              <HeaderCard
                header={header}
                filterName={categories.find((c) => c.id === categoryId)?.name}
                onClearFilter={() => setCategoryId(undefined)}
              />
              <Text style={{ fontSize: 13, fontWeight: '600', color: colors.secondaryLabel }}>
                {totalPages && totalPages > 1 ? `Lots · ${loadedPages} of ${totalPages} pages loaded` : 'Lots'}
              </Text>
            </View>
          ) : undefined
        }
        ListEmptyComponent={
          query.isPending ? (
            <LoadingView />
          ) : query.isError ? (
            <ErrorView error={query.error} onRetry={() => query.refetch()} />
          ) : (
            <MessageView icon={icons.tag} title="No Lots" message="This auction has no lots to show." />
          )
        }
        ListFooterComponent={
          lots.length > 0 ? (
            <ListFooter
              loading={query.isFetchingNextPage}
              error={query.isFetchNextPageError ? query.error : undefined}
              onRetry={() => query.fetchNextPage()}
            />
          ) : undefined
        }
      />
      <Stack.Screen options={{ title: header?.title ?? initialTitle ?? 'Auction' }} />
      <HeaderToolbar items={toolbar} />
    </>
  );
}

function HeaderCard({
  header,
  filterName,
  onClearFilter,
}: {
  header: AuctionHeader;
  filterName?: string;
  onClearFilter: () => void;
}) {
  const active = header.status === 'Active';
  return (
    <View style={{ backgroundColor: colors.card, borderRadius: 14, borderCurve: 'continuous', padding: 14, gap: 10 }}>
      <View style={{ gap: 3 }}>
        <Text selectable style={{ fontSize: 17, fontWeight: '600', color: colors.label }}>
          {header.title}
        </Text>
        {header.auctioneer ? <Text style={{ fontSize: 14, color: colors.secondaryLabel }}>{header.auctioneer}</Text> : null}
      </View>
      {header.status ? (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          <View
            style={{
              paddingHorizontal: 8,
              paddingVertical: 2,
              borderRadius: 999,
              backgroundColor: active ? 'rgba(52,199,89,0.2)' : colors.fill,
            }}
          >
            <Text style={{ fontSize: 12, fontWeight: '700', color: active ? colors.green : colors.secondaryLabel }}>
              {header.status}
            </Text>
          </View>
          {header.closingLabel ? <Text style={{ fontSize: 12, color: colors.label }}>{header.closingLabel}</Text> : null}
          <CountdownText
            closesAt={header.closesAt}
            fallback={header.closingDateText}
            isClosed={!active && header.status.toLowerCase().includes('closed')}
            style={{ fontSize: 12, color: colors.secondaryLabel }}
          />
        </View>
      ) : null}
      {header.location ? (
        <InfoLink icon={icons.location} text={header.location} onPress={() => openMaps(header.location!)} />
      ) : null}
      {header.phone ? <InfoLink icon={icons.phone} text={header.phone} onPress={() => call(header.phone!)} /> : null}
      {filterName ? (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          <Icon name={icons.filterOn} size={16} color={colors.tint} />
          <Text style={{ flex: 1, fontSize: 14, color: colors.label }}>Showing {filterName}</Text>
          <Pressable onPress={onClearFilter} hitSlop={8}>
            <Text style={{ fontSize: 14, fontWeight: '600', color: colors.tint }}>Show All</Text>
          </Pressable>
        </View>
      ) : null}
    </View>
  );
}
