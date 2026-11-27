import { Link } from 'expo-router';
import type { ReactNode } from 'react';
import type { StyleProp, ViewStyle } from 'react-native';

import { LinkPressable } from '@/components/link-pressable';
import type { LotSummary } from '@/kbid';
import { hrefFor, openInBrowser, share } from '@/lib/links';
import { useIsWatched, watchlist } from '@/lib/watchlist';

/** Navigates to a lot. On iOS, long-press shows a preview and a watch/share/open menu. */
export function LotLink({ lot, children, style }: { lot: LotSummary; children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const watching = useIsWatched(lot.id);
  return (
    <Link href={hrefFor(lot.url)} asChild>
      <Link.Trigger>
        <LinkPressable style={style}>{children}</LinkPressable>
      </Link.Trigger>
      <Link.Preview />
      <Link.Menu>
        <Link.MenuAction
          title={watching ? 'Remove from Watchlist' : 'Add to Watchlist'}
          icon={watching ? 'star.slash' : 'star'}
          onPress={() => watchlist.toggle(lot)}
        />
        <Link.MenuAction title="Share" icon="square.and.arrow.up" onPress={() => share(lot.url, lot.title)} />
        <Link.MenuAction title="Open on K-BID" icon="safari" onPress={() => openInBrowser(lot.url)} />
      </Link.Menu>
    </Link>
  );
}
