import { useSyncExternalStore } from 'react';

import { kbid, type LotSummary, lotSummary } from '@/kbid';
import { readJSON, writeJSON } from '@/lib/storage';

const KEY = 'watchlist.v1';

let items: LotSummary[] | null = null;
const listeners = new Set<() => void>();

function current(): LotSummary[] {
  items ??= readJSON<LotSummary[]>(KEY, []);
  return items;
}

function commit(next: LotSummary[]) {
  items = next;
  writeJSON(KEY, next);
  listeners.forEach((l) => l());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** Lots the user is watching, persisted locally. Newest additions first. */
export const watchlist = {
  contains: (id: number) => current().some((l) => l.id === id),

  toggle(lot: LotSummary) {
    const list = current();
    commit(list.some((l) => l.id === lot.id) ? list.filter((l) => l.id !== lot.id) : [lot, ...list]);
  },

  remove(id: number) {
    commit(current().filter((l) => l.id !== id));
  },

  /** Replaces stored summaries with fresher copies (only for lots still on the list). */
  update(fresh: LotSummary[]) {
    const byId = new Map(fresh.map((l) => [l.id, l]));
    commit(current().map((l) => byId.get(l.id) ?? l));
  },

  /** Re-fetches every open lot, three at a time, and stores the latest bids and close times. */
  async refresh() {
    const queue = current().filter((l) => !l.isClosed);
    const fresh: LotSummary[] = [];
    const worker = async () => {
      for (let lot = queue.shift(); lot; lot = queue.shift()) {
        try {
          fresh.push(lotSummary(await kbid.lot(lot.url)));
        } catch {
          // Keep the stored copy when a lot can't be loaded.
        }
      }
    };
    await Promise.all([worker(), worker(), worker()]);
    watchlist.update(fresh);
  },
};

export function useWatchlist(): LotSummary[] {
  return useSyncExternalStore(subscribe, current);
}

export function useIsWatched(id: number): boolean {
  return useSyncExternalStore(subscribe, () => watchlist.contains(id));
}
