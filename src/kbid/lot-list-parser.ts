import { HTMLElement, parse } from 'node-html-parser';

import { iconRowText } from './auction-list-parser';
import {
  absAttr, cleaned, dateFromSlashFormat, firstMatch, firstText, isClosedText, matchInt, nonEmpty, removingPrefix,
  secondsFromCountdown, text, urlPath,
} from './helpers';
import type { AuctionHeader, LotCategory, LotPage, LotSummary } from './models';

/**
 * Parses pages that list lots: an auction's lot list (`/auction/<id>?page=N`)
 * and site-wide search results (`/auction/search?...`). Both use the same lot markup.
 */
export function parseLotList(html: string, page: number, includeHeader: boolean, now = Date.now()): LotPage {
  const doc = parse(html);
  const lots: LotSummary[] = [];
  const seen = new Set<number>();

  for (const h4 of doc.querySelectorAll('h4[id^="itemTitle"]')) {
    const lotId = parseInt(h4.id.replace('itemTitle', ''), 10);
    const link = h4.querySelector('a[href]');
    const url = absAttr(link);
    const auctionId = url ? matchInt(urlPath(url), /\/auction\/([0-9]+)/) : undefined;
    if (Number.isNaN(lotId) || seen.has(lotId) || !link || !url || auctionId === undefined) continue;
    seen.add(lotId);

    // Lot markup is a run of sibling `.row`s after the title row: [content][category] on
    // auction pages, with an extra [auction name / location] row first in search results.
    // Collect everything up to the next lot's title row.
    const titleRow = h4.parentNode?.parentNode;
    const block: HTMLElement[] = [];
    let sibling = titleRow?.nextElementSibling ?? null;
    while (sibling && block.length < 8 && !sibling.querySelector('h4[id^="itemTitle"]')) {
      block.push(sibling);
      sibling = sibling.nextElementSibling;
    }
    const element = (css: string) => {
      for (const row of block) {
        const el = row.querySelector(css);
        if (el) return el;
      }
      return undefined;
    };
    const blockText = (css: string) => {
      for (const row of block) {
        const t = firstText(row, css);
        if (t) return t;
      }
      return undefined;
    };

    const lotNumber = titleRow
      ?.querySelectorAll('a')
      .map((a) => text(a))
      .find((t) => t.startsWith('Lot:'));

    const suffix = `_${lotId}`;
    const image = element('img.auction-img') ?? element('img[src*="k-img"]');
    const timer = blockText(`[id^="lot_timer_"][id$="${suffix}"]`) ?? blockText('.lot-timer');
    const closeDiv = element('.auction-listing-timer div[title]');
    const closingText = nonEmpty(text(closeDiv));
    const secs = secondsFromCountdown(timer);
    const closesAt =
      secs !== undefined ? now + secs * 1000 : dateFromSlashFormat(closingText, closeDiv?.getAttribute('title'));

    lots.push({
      id: lotId,
      auctionId,
      lotNumber: lotNumber ? removingPrefix(lotNumber, 'Lot:') : undefined,
      title: text(link),
      auctionTitle: nonEmpty(cleaned(h4.getAttribute('data-auction-title') ?? '')),
      imageURL: absAttr(image, 'src'),
      currentBid: blockText(`[id^="lot_current_bid_"][id$="${suffix}"]`),
      nextRequiredBid: blockText(`[id^="lot_next_required_bid_"][id$="${suffix}"]`),
      highBidder: blockText(`[id^="lot_current_high_bidder_list_"][id$="${suffix}"]`),
      timeRemainingText: timer,
      closingText,
      closesAt,
      isClosed: isClosedText(timer),
      category: blockText('small.categories'),
      url,
    });
  }

  const { hasNext, totalPages } = pagination(doc, page);
  return {
    lots,
    page,
    totalPages,
    hasNextPage: hasNext,
    header: includeHeader ? parseHeader(doc) : undefined,
  };
}

function pagination(doc: HTMLElement, currentPage: number) {
  const pages = doc
    .querySelectorAll('a[href*="page="]')
    .map((a) => matchInt(a.getAttribute('href'), /[?&]page=([0-9]+)/))
    .filter((n): n is number => n !== undefined);
  const totalPages = pages.length ? Math.max(currentPage, ...pages) : undefined;
  const hasNext = doc.querySelector('li.next a[href]') !== null || (totalPages ?? 0) > currentPage;
  return { hasNext, totalPages };
}

function parseHeader(doc: HTMLElement): AuctionHeader | undefined {
  const titleEl = doc.querySelector('h1#auction_title');
  const ogURL = doc.querySelector('meta[property="og:url"]')?.getAttribute('content') ?? '';
  const id = matchInt(ogURL, /\/auction\/([0-9]+)/);
  if (!titleEl || id === undefined) return undefined;

  const body = doc.querySelector('body') ?? doc;
  const location = iconRowText(body, 'bi-globe-americas');
  const phoneEl = body.querySelector('i.bi-telephone-fill')?.parentNode;

  // Lot categories with ids, e.g. <a href="/auction/67054?category_ids=51&search=Search">Exercise/Fitness (271)</a>
  const categories: LotCategory[] = [];
  const seenCats = new Set<number>();
  for (const a of body.querySelectorAll('#showless a[href*="category_ids="]')) {
    const cid = matchInt(a.getAttribute('href'), /category_ids=([0-9]+)/);
    if (cid === undefined || seenCats.has(cid)) continue;
    seenCats.add(cid);
    const t = text(a);
    const count = firstMatch(t, /\(([0-9,]+)\)\s*$/);
    categories.push({
      id: cid,
      name: t.replace(/\s*\([0-9,]+\)\s*$/, ''),
      count: count ? parseInt(count.replace(/,/g, ''), 10) : undefined,
    });
  }

  const timer = body.querySelector('.auction-listing-timer');
  const closeSpan = timer?.querySelector('span[title]');
  const closingDateText = nonEmpty(text(closeSpan));

  return {
    id,
    title: text(titleEl),
    auctioneer: firstText(body, '#affiliate_name a') ?? firstText(body, '#affiliate_name'),
    auctioneerLogoURL: absAttr(body.querySelector('.lot-list-title-container img'), 'src'),
    location: location ? removingPrefix(location, 'Auction Location:') : undefined,
    phone: firstText(phoneEl, 'a[href^="tel:"]'),
    closingLabel: firstText(timer, 'small b'),
    closingDateText,
    closesAt: dateFromSlashFormat(closingDateText, closeSpan?.getAttribute('title')),
    status: firstText(timer, '[class*="auction-status"]'),
    categories,
  };
}
