import { useInfiniteQuery } from '@tanstack/react-query';
import { Stack } from 'expo-router';
import { useState } from 'react';
import { FlatList, Pressable, Text, View } from 'react-native';

import { Icon, icons } from '@/components/icon';
import { LotRow } from '@/components/lot-views';
import { ErrorView, ListFooter, LoadingView, MessageView } from '@/components/state-views';
import { kbid, type LotSummary } from '@/kbid';
import { usePersistedState } from '@/lib/storage';
import { colors } from '@/theme/colors';

/** Site-wide lot search. Runs when the search key is pressed; remembers recent searches. */
export function SearchScreen() {
  const [phrase, setPhrase] = useState('');
  const [recents, setRecents] = usePersistedState<string[]>('recentSearches', []);

  const query = useInfiniteQuery({
    queryKey: ['search', phrase],
    queryFn: ({ pageParam, signal }) => kbid.search(phrase, pageParam, signal),
    initialPageParam: 1,
    getNextPageParam: (last) => (last.hasNextPage && last.lots.length > 0 ? last.page + 1 : undefined),
    enabled: phrase.length > 0,
  });

  const submit = (text: string) => {
    const term = text.trim();
    if (!term) return;
    setPhrase(term);
    setRecents([term, ...recents.filter((r) => r.toLowerCase() !== term.toLowerCase())].slice(0, 10));
  };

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

  return (
    <>
      {phrase ? (
        <FlatList
          data={lots}
          keyExtractor={(l) => String(l.id)}
          renderItem={({ item }) => <LotRow lot={item} showAuction />}
          contentInsetAdjustmentBehavior="automatic"
          keyboardDismissMode="on-drag"
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{ padding: 16, gap: 8, flexGrow: 1 }}
          onEndReached={() => {
            if (query.hasNextPage && !query.isFetchingNextPage && !query.isError) query.fetchNextPage();
          }}
          onEndReachedThreshold={1.5}
          refreshing={query.isRefetching && !query.isFetchingNextPage}
          onRefresh={() => void query.refetch()}
          ListEmptyComponent={
            query.isPending ? (
              <LoadingView />
            ) : query.isError ? (
              <ErrorView error={query.error} onRetry={() => query.refetch()} />
            ) : (
              <MessageView icon={icons.search} title="No Results" message={`No open lots match “${phrase}”.`} />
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
      ) : (
        <FlatList
          data={recents}
          keyExtractor={(r) => r}
          contentInsetAdjustmentBehavior="automatic"
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{ padding: 16, flexGrow: 1 }}
          ListHeaderComponent={
            recents.length > 0 ? (
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', paddingBottom: 8 }}>
                <Text style={{ fontSize: 13, fontWeight: '600', color: colors.secondaryLabel }}>Recent Searches</Text>
                <Pressable onPress={() => setRecents([])} hitSlop={8}>
                  <Text style={{ fontSize: 13, color: colors.tint }}>Clear</Text>
                </Pressable>
              </View>
            ) : undefined
          }
          renderItem={({ item, index }) => (
            <Pressable
              onPress={() => submit(item)}
              android_ripple={{ color: colors.separator as string }}
              style={({ pressed }) => ({
                flexDirection: 'row',
                alignItems: 'center',
                gap: 12,
                paddingVertical: 12,
                borderTopWidth: index === 0 ? 0 : 0.5,
                borderTopColor: colors.separator,
                opacity: pressed && process.env.EXPO_OS === 'ios' ? 0.6 : 1,
              })}
            >
              <Icon name={icons.recent} size={18} color={colors.tertiaryLabel} />
              <Text style={{ flex: 1, fontSize: 16, color: colors.label }}>{item}</Text>
            </Pressable>
          )}
          ListEmptyComponent={
            <MessageView icon={icons.search} title="Search K-BID" message="Find lots across every open auction." />
          }
        />
      )}
      <Stack.SearchBar
        placeholder="Search all lots"
        autoCapitalize="none"
        onSearchButtonPress={(e) => submit(e.nativeEvent.text)}
        onChangeText={(e) => {
          if (!e.nativeEvent.text) setPhrase('');
        }}
        onCancelButtonPress={() => setPhrase('')}
      />
    </>
  );
}
