/** A region filter for the auction list. Maps to `/auction/list/<slug>` on k-bid.com. */
export const AUCTION_REGIONS = [
  { slug: '', name: 'All Active' },
  { slug: 'minnesota', name: 'Minnesota' },
  { slug: 'wisconsin', name: 'Wisconsin' },
  { slug: 'iowa', name: 'Iowa' },
  { slug: 'north-dakota', name: 'North Dakota' },
  { slug: 'south-dakota', name: 'South Dakota' },
  { slug: 'nebraska', name: 'Nebraska' },
  { slug: 'kansas', name: 'Kansas' },
  { slug: 'missouri', name: 'Missouri' },
  { slug: 'closed', name: 'Recently Closed' },
] as const;

export type AuctionRegion = (typeof AUCTION_REGIONS)[number]['slug'];

/** One auction as it appears in the auction list. */
export interface AuctionSummary {
  id: number;
  title: string;
  auctioneer?: string;
  auctioneerLogoURL?: string;
  location?: string;
  phone?: string;
  categories?: string;
  itemCount?: number;
  /** e.g. "Begins Closing Monday" */
  closingLabel?: string;
  /** e.g. "11/30/2026 07:00 pm" */
  closingDateText?: string;
  /** Epoch milliseconds. */
  closesAt?: number;
  status?: string;
  shipping?: string;
  onlinePayment: boolean;
  previews: LotPreview[];
  url: string;
}

/** A thumbnail shown on an auction card. */
export interface LotPreview {
  title: string;
  currentBid?: string;
  imageURL?: string;
  url: string;
}

/** A lot as it appears in an auction's lot list or in search results. Also what the watchlist stores. */
export interface LotSummary {
  /** K-BID's internal lot id (stable across pages). */
  id: number;
  auctionId: number;
  lotNumber?: string;
  title: string;
  auctionTitle?: string;
  imageURL?: string;
  currentBid?: string;
  nextRequiredBid?: string;
  highBidder?: string;
  timeRemainingText?: string;
  closingText?: string;
  /** Epoch milliseconds. */
  closesAt?: number;
  isClosed: boolean;
  category?: string;
  url: string;
}

export interface LotCategory {
  id: number;
  name: string;
  count?: number;
}

/** Header info shown at the top of an auction's lot list. */
export interface AuctionHeader {
  id: number;
  title: string;
  auctioneer?: string;
  auctioneerLogoURL?: string;
  location?: string;
  phone?: string;
  closingLabel?: string;
  closingDateText?: string;
  closesAt?: number;
  status?: string;
  categories: LotCategory[];
}

/** One page of lots (an auction page or a search results page). */
export interface LotPage {
  lots: LotSummary[];
  page: number;
  totalPages?: number;
  hasNextPage: boolean;
  header?: AuctionHeader;
}

export interface LotImage {
  full: string;
  thumbnail?: string;
}

export interface BidHistoryEntry {
  bidder: string;
  time: string;
  amount: string;
}

export interface ScheduleEntry {
  date: string;
  time: string;
}

export interface ScheduleSection {
  title: string;
  entries: ScheduleEntry[];
  note?: string;
}

export interface BidIncrement {
  range: string;
  increment: string;
}

export interface InfoSection {
  title: string;
  text: string;
}

/** Everything on a lot's detail page. */
export interface LotDetail {
  id: number;
  auctionId: number;
  lotNumber?: string;
  title: string;
  auctionTitle?: string;
  auctioneer?: string;
  auctioneerLogoURL?: string;
  location?: string;
  phone?: string;
  category?: string;
  images: LotImage[];
  currentBid?: string;
  nextRequiredBid?: string;
  highBidder?: string;
  reserveStatus?: string;
  buyNow?: string;
  bidCount?: number;
  timeRemainingText?: string;
  scheduledCloseText?: string;
  closesAt?: number;
  isClosed: boolean;
  shipping?: string;
  onlinePayment: boolean;
  descriptionText: string;
  auctionInfo?: string;
  schedule: ScheduleSection[];
  increments: BidIncrement[];
  sections: InfoSection[];
  bidHistory: BidHistoryEntry[];
  previousLotURL?: string;
  nextLotURL?: string;
  url: string;
}

/** K-BID serves `M_<name>` medium and `T_<name>` thumbnail variants next to the full image. */
export function mediumImageURL(full: string): string {
  return full.replace(/\/([^/?#]+)(?=[?#]|$)/, '/M_$1');
}

/** Lot lists only link the 300px `M_` photo; the full-size photo sits beside it without the prefix. */
export function fullImageURL(imageURL: string | undefined): string | undefined {
  return imageURL?.replace(/\/[MT]_([^/?#]+)(?=[?#]|$)/, '/$1');
}

/** A summary suitable for saving to the watchlist. */
export function lotSummary(lot: LotDetail): LotSummary {
  return {
    id: lot.id,
    auctionId: lot.auctionId,
    lotNumber: lot.lotNumber,
    title: lot.title,
    auctionTitle: lot.auctionTitle,
    imageURL: lot.images[0] ? mediumImageURL(lot.images[0].full) : undefined,
    currentBid: lot.currentBid,
    nextRequiredBid: lot.nextRequiredBid,
    highBidder: lot.highBidder,
    timeRemainingText: lot.timeRemainingText,
    closingText: lot.scheduledCloseText,
    closesAt: lot.closesAt,
    isClosed: lot.isClosed,
    category: lot.category,
    url: lot.url,
  };
}
