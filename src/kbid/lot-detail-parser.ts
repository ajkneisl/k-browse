import { HTMLElement, NodeType, parse } from 'node-html-parser';

import {
  absAttr, attr, cleaned, dateFromLongFormat, firstInt, firstText, isClosedText, matchInt, nonEmpty,
  readableText, removingPrefix, secondsFromCountdown, text, urlPath,
} from './helpers';
import type { BidHistoryEntry, BidIncrement, InfoSection, LotDetail, LotImage, ScheduleSection } from './models';

export class NotALotPageError extends Error {
  constructor() {
    super("This page doesn't look like a K-BID lot.");
  }
}

/** Parses a lot detail page (`/auction/<auctionId>/item/<lot>`). */
export function parseLotDetail(html: string, url: string, now = Date.now()): LotDetail {
  const doc = parse(html);
  // Lenient parsing can leave <body> out of the tree on malformed pages; search the whole document then.
  const body = doc.querySelector('body') ?? doc;

  // Lot id: from the current-bid span id ("lot_current_bid_lot_k-bid_67054_6647244"),
  // falling back to "Item: 105ee-6647244".
  const bidSpan = body.querySelector('span[id^="lot_current_bid_"]');
  const lotId =
    matchInt(bidSpan?.id, /_([0-9]+)$/) ?? matchInt(firstText(body, '.lot-guid'), /-([0-9]+)$/);
  if (lotId === undefined) throw new NotALotPageError();

  const ogURL = doc.querySelector('meta[property="og:url"]')?.getAttribute('content') ?? url;
  const auctionId =
    matchInt(ogURL, /\/auction\/([0-9]+)/) ?? matchInt(urlPath(url), /\/auction\/([0-9]+)/) ?? 0;

  const lotTitles = body.querySelectorAll('span.lot-title').map((el) => text(el));
  const pageTitle = text(doc.querySelector('title')).split(' for Sale')[0] ?? '';
  const title = lotTitles.find((t) => !t.startsWith('Lot #')) ?? pageTitle;
  const lotNumberText = lotTitles.find((t) => t.startsWith('Lot #'));

  const auctionTitle = firstText(body, 'h3#auction_title a');

  const timer = firstText(body, '[id^="lot_timer_"]');
  const scheduled = firstText(body, '#lot_scheduled_close');
  const secs = secondsFromCountdown(timer);
  const closesAt = secs !== undefined ? now + secs * 1000 : dateFromLongFormat(scheduled);

  const descEl = body.querySelector('.lot-detail-description');
  // Drop the "Lot Description:" label that leads the block.
  descEl?.childNodes
    .find((n) => n.nodeType === NodeType.ELEMENT_NODE && (n as HTMLElement).tagName === 'STRONG')
    ?.remove();

  const truck =
    body.querySelector('#lot_description i[class*="bi-truck"]') ?? body.querySelector('i[class*="bi-truck"]');
  const category = firstText(body, '#lot_category');
  const highBidder = firstText(body, '[id^="lot_current_high_bidder_detail_"]');
  const infoAlert = body.querySelector('#lot_detail_tab_details > .alert');

  return {
    id: lotId,
    auctionId,
    lotNumber: lotNumberText ? removingPrefix(lotNumberText, 'Lot #') : undefined,
    title,
    auctionTitle: auctionTitle ? cleaned(auctionTitle.replace('(Click to View Lots)', '')) : undefined,
    auctioneer: firstText(body, '#affiliate_name a') ?? firstText(body, '#affiliate_name'),
    auctioneerLogoURL: absAttr(body.querySelector('img.affiliate-logo-img'), 'src'),
    location: firstText(body, '#contact_info span'),
    phone: firstText(body, '#contact_info a[href^="tel:"]'),
    category: category ? removingPrefix(category, 'Category:') : undefined,
    images: parseImages(html),
    currentBid: nonEmpty(text(bidSpan)),
    nextRequiredBid: firstText(body, '[id^="lot_next_required_bid_"]'),
    highBidder: highBidder ? removingPrefix(highBidder, 'High Bidder:') : undefined,
    reserveStatus: firstText(body, '[id^="lot_reserve_met_"]'),
    buyNow: firstText(body, '.lot_buy_now'),
    bidCount: firstInt(firstText(body, '[id^="lot_bid_history_count_"]')),
    timeRemainingText: timer,
    scheduledCloseText: scheduled,
    closesAt,
    isClosed: isClosedText(timer),
    shipping: attr(truck, 'title'),
    onlinePayment: body.querySelector('i[title*="Online Payment"]') !== null,
    descriptionText: descEl ? readableText(descEl) : '',
    auctionInfo: infoAlert ? nonEmpty(readableText(infoAlert)) : undefined,
    schedule: parseSchedule(body),
    increments: parseIncrements(body),
    sections: parseTabs(body),
    bidHistory: parseBidHistory(body),
    previousLotURL: navURL(body, 'prev'),
    nextLotURL: navURL(body, 'next'),
    url,
  };
}

/** Photos come from an inline `var galleriaData = [...]` JSON array. */
function parseImages(html: string): LotImage[] {
  const json = html.match(/var\s+galleriaData\s*=\s*(\[[\s\S]*?\]);/)?.[1];
  if (!json) return [];
  try {
    const entries = JSON.parse(json) as { image?: string; thumb?: string }[];
    return entries.flatMap((e) => (e.image ? [{ full: e.image, thumbnail: e.thumb || undefined }] : []));
  } catch {
    return [];
  }
}

function parseSchedule(body: HTMLElement): ScheduleSection[] {
  const blocks: [string, string][] = [
    ['#lot_detail_tab_details_inspection', 'Inspection'],
    ['#lot_detail_tab_details_closing', 'Auction Closing'],
    ['#lot_detail_tab_details_removal', 'Removal'],
  ];
  return blocks.flatMap(([css, fallbackTitle]) => {
    const block = body.querySelector(css);
    if (!block) return [];
    const heading = firstText(block, 'h4');
    const entries = block.querySelectorAll('.row').flatMap((row) => {
      const cols = row.children.map((c) => text(c));
      return cols.length >= 2 && cols[0] ? [{ date: cols[0], time: cols[1] }] : [];
    });
    const note = firstText(block, 'u');
    if (entries.length === 0 && !note) return [];
    return [{ title: heading ? heading.replace(/:/g, '') : fallbackTitle, entries, note }];
  });
}

function parseIncrements(body: HTMLElement): BidIncrement[] {
  return body.querySelectorAll('#lot_detail_tab_details_increments tbody tr').flatMap((tr) => {
    const tds = tr.querySelectorAll('td').map((td) => text(td));
    return tds.length >= 4 ? [{ range: `${tds[0]} – ${tds[2]}`, increment: tds[3] }] : [];
  });
}

/** The non-"Details" tabs: Terms, Directions, Shipping, Payment Info, Removal. */
function parseTabs(body: HTMLElement): InfoSection[] {
  // Matched without the #lot_detail_tabs wrapper: the page's markup is malformed enough that the
  // lenient parser drops that wrapper from the tree.
  return body.querySelectorAll('ul.nav-tabs a[href^="#lot_detail_tab_"]').flatMap((a) => {
    const target = a.getAttribute('href') ?? '';
    if (target === '#lot_detail_tab_details' || target.length < 2) return [];
    const pane = body.querySelector(`[id="${target.slice(1)}"]`);
    if (!pane) return [];
    const t = readableText(pane);
    return t ? [{ title: text(a), text: t }] : [];
  });
}

function parseBidHistory(body: HTMLElement): BidHistoryEntry[] {
  return body.querySelectorAll('tbody[id^="lot_bid_history_tbody_"] tr').flatMap((tr) => {
    const tds = tr.querySelectorAll('td');
    if (tds.length < 3) return [];
    const bidderId = firstText(tr, '.bidder-id');
    return [{ bidder: bidderId ? `#${bidderId}` : text(tds[0]), time: text(tds[1]), amount: text(tds[2]) }];
  });
}

function navURL(body: HTMLElement, id: 'prev' | 'next'): string | undefined {
  const direct = absAttr(body.querySelector(`a#${id}_lot_nav[href]`));
  if (direct) return direct;
  const button = body.querySelector(`#lot_${id}_btn`);
  return absAttr(button?.closest('a[href]'));
}
