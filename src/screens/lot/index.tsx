import { useQuery } from '@tanstack/react-query';
import * as Haptics from 'expo-haptics';
import { Link, router, Stack } from 'expo-router';
import { useEffect } from 'react';
import { Pressable, RefreshControl, ScrollView, Text, View } from 'react-native';

import { CountdownText } from '@/components/countdown-text';
import { BodyText, InfoLink, Row, Section } from '@/components/disclosure';
import { HeaderToolbar } from '@/components/header-toolbar';
import { Icon, type IconName, icons } from '@/components/icon';
import { LinkPressable } from '@/components/link-pressable';
import { ErrorView, LoadingView } from '@/components/state-views';
import { kbid, type LotDetail, lotSummary } from '@/kbid';
import { auctionHref, call, hrefFor, openInBrowser, openMaps, share } from '@/lib/links';
import { useIsWatched, watchlist } from '@/lib/watchlist';
import { colors } from '@/theme/colors';

import { Gallery } from './gallery';

export function LotScreen({ url }: { url: string }) {
  const query = useQuery({ queryKey: ['lot', url], queryFn: ({ signal }) => kbid.lot(url, signal) });
  const lot = query.data;

  // Keep a watched lot's stored bid and close time current.
  useEffect(() => {
    if (lot && watchlist.contains(lot.id)) watchlist.update([lotSummary(lot)]);
  }, [lot]);

  return (
    <>
      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={{ flexGrow: 1, paddingBottom: 32 }}
        refreshControl={<RefreshControl refreshing={query.isRefetching} onRefresh={() => void query.refetch()} />}
      >
        {lot ? (
          <LotContent lot={lot} />
        ) : query.isError ? (
          <ErrorView error={query.error} onRetry={() => query.refetch()} />
        ) : (
          <LoadingView />
        )}
      </ScrollView>
      <Stack.Screen options={{ title: lot?.lotNumber ? `Lot ${lot.lotNumber}` : '' }} />
      <HeaderToolbar
        items={[
          {
            type: 'button',
            key: 'prev',
            label: 'Previous Lot',
            icon: icons.previous,
            disabled: !lot?.previousLotURL,
            onPress: () => lot?.previousLotURL && router.replace(hrefFor(lot.previousLotURL)),
          },
          {
            type: 'button',
            key: 'next',
            label: 'Next Lot',
            icon: icons.next,
            disabled: !lot?.nextLotURL,
            onPress: () => lot?.nextLotURL && router.replace(hrefFor(lot.nextLotURL)),
          },
          {
            type: 'menu',
            key: 'more',
            label: 'More',
            icon: icons.more,
            sections: [
              {
                actions: [
                  { title: 'Share', icon: icons.share, onPress: () => share(url, lot?.title) },
                  { title: 'Open on K-BID', icon: icons.safari, onPress: () => openInBrowser(url) },
                ],
              },
            ],
          },
        ]}
      />
    </>
  );
}

function LotContent({ lot }: { lot: LotDetail }) {
  const category = lot.category?.split(' > ').pop();
  return (
    <View style={{ gap: 16 }}>
      <Gallery images={lot.images} lotURL={lot.url} />

      <View style={{ paddingHorizontal: 16, gap: 6 }}>
        <Text selectable style={{ fontSize: 22, fontWeight: '700', color: colors.label }}>
          {lot.title}
        </Text>
        <Text style={{ fontSize: 13, color: colors.secondaryLabel }}>
          {[lot.lotNumber && `Lot ${lot.lotNumber}`, category].filter(Boolean).join(' · ')}
        </Text>
        {lot.auctionTitle ? (
          <Link href={auctionHref(lot.auctionId, lot.auctionTitle)} asChild>
            <LinkPressable style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
              <Text numberOfLines={2} style={{ flexShrink: 1, fontSize: 14, color: colors.tint }}>
                {lot.auctionTitle}
              </Text>
              <Icon name={icons.chevronRight} size={12} color={colors.tint} />
            </LinkPressable>
          </Link>
        ) : null}
      </View>

      <View style={{ paddingHorizontal: 16, gap: 16 }}>
        <BidCard lot={lot} />

        {lot.shipping || lot.onlinePayment ? (
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {lot.shipping ? <Chip icon={icons.shipping} text={lot.shipping} /> : null}
            {lot.onlinePayment ? <Chip icon={icons.card} text="Online Payment" /> : null}
          </View>
        ) : null}

        {lot.descriptionText ? (
          <Section title="Description">
            <BodyText>{lot.descriptionText}</BodyText>
          </Section>
        ) : null}

        {lot.schedule.length > 0 ? (
          <Section title="Schedule">
            {lot.schedule.map((s) => (
              <View key={s.title} style={{ gap: 4 }}>
                <Text style={{ fontSize: 14, fontWeight: '600', color: colors.label }}>{s.title}</Text>
                {s.entries.map((e, i) => (
                  <Row key={i} label={e.date} value={e.time} />
                ))}
                {s.note ? <Text style={{ fontSize: 13, color: colors.secondaryLabel }}>{s.note}</Text> : null}
              </View>
            ))}
          </Section>
        ) : null}

        {lot.bidHistory.length > 0 ? (
          <Section title={`Bid History (${lot.bidCount ?? lot.bidHistory.length})`} collapsible initiallyOpen={lot.bidHistory.length <= 5}>
            {lot.bidHistory.map((b, i) => (
              <View key={i} style={{ flexDirection: 'row', gap: 12 }}>
                <Text style={{ flex: 1, fontSize: 14, color: colors.label }}>{b.bidder}</Text>
                <Text style={{ fontSize: 13, color: colors.secondaryLabel }}>{b.time}</Text>
                <Text style={{ minWidth: 72, textAlign: 'right', fontSize: 14, fontWeight: '600', color: colors.label }}>
                  {b.amount}
                </Text>
              </View>
            ))}
          </Section>
        ) : null}

        {lot.auctionInfo ? (
          <Section title="Auction Information" collapsible>
            <BodyText>{lot.auctionInfo}</BodyText>
          </Section>
        ) : null}

        {lot.increments.length > 0 ? (
          <Section title="Bid Increments" collapsible>
            {lot.increments.map((inc) => (
              <Row key={inc.range} label={inc.range} value={inc.increment} />
            ))}
          </Section>
        ) : null}

        {lot.sections.map((s) => (
          <Section key={s.title} title={s.title} collapsible>
            <BodyText>{s.text}</BodyText>
          </Section>
        ))}

        {lot.auctioneer || lot.location || lot.phone ? (
          <Section title="Contact">
            {lot.auctioneer ? <Text style={{ fontSize: 15, color: colors.label }}>{lot.auctioneer}</Text> : null}
            {lot.location ? <InfoLink icon={icons.location} text={lot.location} onPress={() => openMaps(lot.location!)} /> : null}
            {lot.phone ? <InfoLink icon={icons.phone} text={lot.phone} onPress={() => call(lot.phone!)} /> : null}
          </Section>
        ) : null}
      </View>
    </View>
  );
}

function BidCard({ lot }: { lot: LotDetail }) {
  const watching = useIsWatched(lot.id);
  const toggleWatch = () => {
    if (process.env.EXPO_OS === 'ios') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    watchlist.toggle(lotSummary(lot));
  };
  const details: [string, string | undefined][] = [
    ['Next required bid', lot.isClosed ? undefined : lot.nextRequiredBid],
    ['High bidder', lot.highBidder],
    ['Bids', lot.bidCount?.toString()],
    ['Reserve', lot.reserveStatus],
    ['Buy now', lot.buyNow],
    ['Closes', lot.scheduledCloseText],
  ];
  return (
    <View style={{ backgroundColor: colors.card, borderRadius: 14, borderCurve: 'continuous', padding: 14, gap: 12 }}>
      <View style={{ flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between' }}>
        <View>
          <Text style={{ fontSize: 12, color: colors.secondaryLabel }}>{lot.isClosed ? 'Final bid' : 'Current bid'}</Text>
          <Text selectable style={{ fontSize: 30, fontWeight: '700', color: colors.tint }}>
            {lot.currentBid ?? '—'}
          </Text>
        </View>
        <View style={{ alignItems: 'flex-end' }}>
          <Text style={{ fontSize: 12, color: colors.secondaryLabel }}>{lot.isClosed ? 'Status' : 'Time left'}</Text>
          <CountdownText
            closesAt={lot.closesAt}
            fallback={lot.timeRemainingText}
            isClosed={lot.isClosed}
            style={{ fontSize: 20, fontWeight: '600' }}
          />
        </View>
      </View>
      <View style={{ gap: 6 }}>
        {details.map(([label, value]) => (value ? <Row key={label} label={label} value={value} /> : null))}
      </View>
      <View style={{ flexDirection: 'row', gap: 10 }}>
        {!lot.isClosed ? (
          <Pressable
            onPress={() => openInBrowser(lot.url)}
            style={({ pressed }) => ({
              flex: 1,
              alignItems: 'center',
              paddingVertical: 12,
              borderRadius: 12,
              borderCurve: 'continuous',
              backgroundColor: colors.tint,
              opacity: pressed ? 0.8 : 1,
            })}
          >
            <Text style={{ color: colors.onTint, fontSize: 16, fontWeight: '600' }}>Bid on K-BID</Text>
          </Pressable>
        ) : null}
        <Pressable
          onPress={toggleWatch}
          accessibilityLabel={watching ? 'Remove from Watchlist' : 'Add to Watchlist'}
          style={({ pressed }) => ({
            flex: lot.isClosed ? 1 : undefined,
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 6,
            paddingVertical: 12,
            paddingHorizontal: 16,
            borderRadius: 12,
            borderCurve: 'continuous',
            backgroundColor: colors.fill,
            opacity: pressed ? 0.7 : 1,
          })}
        >
          <Icon name={watching ? icons.watching : icons.watch} size={18} color={watching ? colors.star : colors.tint} />
          <Text style={{ color: colors.tint, fontSize: 16, fontWeight: '600' }}>{watching ? 'Watching' : 'Watch'}</Text>
        </Pressable>
      </View>
    </View>
  );
}

function Chip({ icon, text }: { icon: IconName; text: string }) {
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        paddingHorizontal: 10,
        paddingVertical: 6,
        borderRadius: 999,
        backgroundColor: colors.card,
      }}
    >
      <Icon name={icon} size={14} />
      <Text style={{ fontSize: 13, color: colors.secondaryLabel }}>{text}</Text>
    </View>
  );
}
