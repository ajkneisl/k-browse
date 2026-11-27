import { Text, View } from 'react-native';

import { CountdownText } from '@/components/countdown-text';
import { LotLink } from '@/components/lot-link';
import { RemoteImage } from '@/components/remote-image';
import { WatchButton } from '@/components/watch-button';
import { fullImageURL, type LotSummary } from '@/kbid';
import { colors } from '@/theme/colors';

/** How an auction's lots are laid out. Persisted across launches. */
export type LotLayout = 'list' | 'cards' | 'grid';

const radius = { borderRadius: 14, borderCurve: 'continuous' } as const;

/** Compact row: thumbnail, title, bid and countdown, with a watch toggle at the end. */
export function LotRow({ lot, showAuction = false }: { lot: LotSummary; showAuction?: boolean }) {
  const subtitle = showAuction && lot.auctionTitle ? lot.auctionTitle : lot.lotNumber ? `Lot ${lot.lotNumber}` : undefined;
  return (
    <View style={[{ flexDirection: 'row', alignItems: 'center', backgroundColor: colors.card, overflow: 'hidden' }, radius]}>
      <LotLink lot={lot} style={{ flex: 1, flexDirection: 'row', gap: 12, padding: 10, paddingRight: 0 }}>
        <RemoteImage url={lot.imageURL} style={{ width: 76, height: 76, borderRadius: 8, borderCurve: 'continuous' }} />
        <View style={{ flex: 1, gap: 4 }}>
          <Text numberOfLines={2} style={{ fontSize: 15, fontWeight: '600', color: colors.label }}>
            {lot.title}
          </Text>
          {subtitle ? (
            <Text numberOfLines={1} style={{ fontSize: 12, color: colors.secondaryLabel }}>
              {subtitle}
            </Text>
          ) : null}
          <View style={{ flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', marginTop: 'auto' }}>
            <Text style={{ fontSize: 15, fontWeight: '700', color: colors.tint }}>{lot.currentBid ?? ''}</Text>
            <CountdownText
              closesAt={lot.closesAt}
              fallback={lot.timeRemainingText}
              isClosed={lot.isClosed}
              style={{ fontSize: 12 }}
            />
          </View>
        </View>
      </LotLink>
      <WatchButton lot={lot} variant="inline" />
    </View>
  );
}

/** Full-width card with a large photo on top. */
export function LotCard({ lot }: { lot: LotSummary }) {
  const category = lot.category?.split(' > ').pop();
  return (
    <View style={[{ backgroundColor: colors.card, overflow: 'hidden' }, radius]}>
      <LotLink lot={lot}>
        <RemoteImage url={fullImageURL(lot.imageURL)} style={{ aspectRatio: 4 / 3 }} />
        <View style={{ padding: 12, gap: 8 }}>
          <Text numberOfLines={2} style={{ fontSize: 17, fontWeight: '600', color: colors.label }}>
            {lot.title}
          </Text>
          <Text numberOfLines={1} style={{ fontSize: 12, color: colors.secondaryLabel }}>
            {[lot.lotNumber && `Lot ${lot.lotNumber}`, category].filter(Boolean).join(' · ')}
          </Text>
          <View style={{ flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between' }}>
            <View style={{ gap: 1 }}>
              <Text style={{ fontSize: 11, color: colors.secondaryLabel }}>{lot.isClosed ? 'Final bid' : 'Current bid'}</Text>
              <Text style={{ fontSize: 22, fontWeight: '700', color: colors.tint }}>{lot.currentBid ?? '—'}</Text>
            </View>
            <View style={{ alignItems: 'flex-end', gap: 1 }}>
              {!lot.isClosed && lot.nextRequiredBid ? (
                <Text style={{ fontSize: 11, color: colors.secondaryLabel }}>Next {lot.nextRequiredBid}</Text>
              ) : null}
              <CountdownText
                closesAt={lot.closesAt}
                fallback={lot.timeRemainingText}
                isClosed={lot.isClosed}
                style={{ fontSize: 15, fontWeight: '600' }}
              />
            </View>
          </View>
        </View>
      </LotLink>
      <View style={{ position: 'absolute', top: 4, right: 4 }}>
        <WatchButton lot={lot} />
      </View>
    </View>
  );
}

/** Square-photo tile for the two-column grid. */
export function LotGridTile({ lot }: { lot: LotSummary }) {
  return (
    <View style={{ flex: 1 }}>
      <LotLink lot={lot} style={{ gap: 6 }}>
        <View>
          <RemoteImage url={fullImageURL(lot.imageURL)} style={[{ aspectRatio: 1 }, radius]} />
          {lot.currentBid ? (
            <View
              style={{
                position: 'absolute',
                left: 6,
                bottom: 6,
                paddingHorizontal: 8,
                paddingVertical: 3,
                borderRadius: 999,
                backgroundColor: 'rgba(0,0,0,0.6)',
              }}
            >
              <Text style={{ fontSize: 12, fontWeight: '700', color: '#ffffff' }}>{lot.currentBid}</Text>
            </View>
          ) : null}
        </View>
        <Text numberOfLines={2} style={{ fontSize: 13, fontWeight: '600', color: colors.label, minHeight: 34 }}>
          {lot.title}
        </Text>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 4 }}>
          <Text style={{ fontSize: 11, color: colors.secondaryLabel }}>{lot.lotNumber ? `Lot ${lot.lotNumber}` : ''}</Text>
          <CountdownText closesAt={lot.closesAt} fallback={lot.timeRemainingText} isClosed={lot.isClosed} style={{ fontSize: 11 }} />
        </View>
      </LotLink>
      <View style={{ position: 'absolute', top: 0, right: 0 }}>
        <WatchButton lot={lot} />
      </View>
    </View>
  );
}
