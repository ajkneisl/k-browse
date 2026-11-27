import { parseAuctionList } from './auction-list-parser';
import { BASE_URL } from './helpers';
import { parseLotDetail } from './lot-detail-parser';
import { parseLotList } from './lot-list-parser';
import type { AuctionRegion, AuctionSummary, LotDetail, LotPage } from './models';

/**
 * k-bid.com rejects non-browser user agents with a 403, so requests send the user agent a
 * mobile browser on this platform would, with the app identified at the end.
 */
const USER_AGENT =
  process.env.EXPO_OS === 'android'
    ? 'Mozilla/5.0 (Linux; Android 15) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Mobile Safari/537.36 KBrowse/1.0'
    : 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 KBrowse/1.0';

export class KBidHTTPError extends Error {
  constructor(public status: number) {
    super(`K-BID returned an error (HTTP ${status}).`);
  }
}

async function fetchHTML(url: string, signal?: AbortSignal): Promise<string> {
  const response = await fetch(url, {
    signal,
    headers: {
      'User-Agent': USER_AGENT,
      Accept: 'text/html,application/xhtml+xml',
      'Accept-Language': 'en-US,en;q=0.9',
    },
  });
  if (!response.ok) throw new KBidHTTPError(response.status);
  return response.text();
}

function pageURL(path: string, query: Record<string, string | number | undefined> = {}): string {
  const params = Object.entries(query)
    .filter(([, v]) => v !== undefined)
    .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(String(v))}`)
    .join('&');
  return `${BASE_URL}${path}${params ? `?${params}` : ''}`;
}

/** Fetches and parses pages from k-bid.com. The site has no public API, so this reads the
 * same server-rendered HTML a browser would. */
export const kbid = {
  async auctions(region: AuctionRegion = '', signal?: AbortSignal): Promise<AuctionSummary[]> {
    const html = await fetchHTML(pageURL(region ? `/auction/list/${region}` : '/auction/list'), signal);
    return parseAuctionList(html);
  },

  /** One page of an auction's lots. `page` is 1-based. Pass `categoryId` to filter. */
  async lots(auctionId: number, page = 1, categoryId?: number, signal?: AbortSignal): Promise<LotPage> {
    const url = pageURL(`/auction/${auctionId}`, {
      category_ids: categoryId,
      search: categoryId !== undefined ? 'Search' : undefined,
      page: page > 1 ? page : undefined,
    });
    return parseLotList(await fetchHTML(url, signal), page, page === 1);
  },

  /** Site-wide lot search across all active auctions. `page` is 1-based. */
  async search(phrase: string, page = 1, signal?: AbortSignal): Promise<LotPage> {
    const url = pageURL('/auction/search', {
      search: 'submit',
      search_phrase_inline: phrase,
      page: page > 1 ? page : undefined,
    });
    return parseLotList(await fetchHTML(url, signal), page, false);
  },

  async lot(url: string, signal?: AbortSignal): Promise<LotDetail> {
    return parseLotDetail(await fetchHTML(url, signal), url);
  },
};
