import { HTMLElement, parse } from 'node-html-parser';

import {
  absAttr, attr, BASE_URL, cleaned, dateFromSlashFormat, firstInt, firstText, matchInt, nonEmpty,
  secondsFromCountdown, text,
} from './helpers';
import type { AuctionSummary, LotPreview } from './models';

/** Parses `/auction/list[/<region>]` pages. */
export function parseAuctionList(html: string, now = Date.now()): AuctionSummary[] {
  const doc = parse(html);
  const seen = new Set<number>();
  const results: AuctionSummary[] = [];

  for (const panel of doc.querySelectorAll('div.panel')) {
    const titleLink = panel.querySelector('span.auction-title a[href]');
    const id = auctionIdFromHref(titleLink?.getAttribute('href'));
    if (!titleLink || id === undefined || seen.has(id)) continue;
    seen.add(id);

    // Left column: auctioneer logo + name.
    const logo = panel.querySelector('img[src*="affiliate_logo"]');
    const auctioneer = firstText(panel, 'p strong') ?? attr(logo, 'alt');

    // Location / phone / categories live in divs that start with an icon.
    const location = iconRowText(panel, 'bi-globe-americas');
    const phone = firstText(panel, 'a[href^="tel:"]');
    let categories: string | undefined;
    let itemCount: number | undefined;
    const catRow = iconRowText(panel, 'bi-tag-fill');
    if (catRow) {
      const parts = catRow.split('|');
      categories = nonEmpty(cleaned(parts[0]));
      if (parts.length > 1) itemCount = firstInt(parts[parts.length - 1]);
    }

    // Timer column.
    const timer = panel.querySelector('.auction-listing-timer');
    const closeSpan = timer?.querySelector('span[title]');
    const closingDateText = nonEmpty(text(closeSpan));
    const remaining = firstText(timer, 'b.text-info');
    const secs = secondsFromCountdown(remaining);
    const closesAt =
      secs !== undefined
        ? now + secs * 1000
        : dateFromSlashFormat(closingDateText, closeSpan?.getAttribute('title'));

    // Preview strip; the slider repeats a lot when it has several photos, so dedupe by link.
    const previews: LotPreview[] = [];
    const seenLots = new Set<string>();
    for (const img of panel.querySelectorAll('ul.light-slider li a[href] img')) {
      const url = absAttr(img.parentNode);
      if (!url || seenLots.has(url)) continue;
      seenLots.add(url);
      const [currentBid, title] = splitPreviewCaption(img.getAttribute('title') ?? '', img.getAttribute('alt') ?? '');
      previews.push({ title, currentBid, imageURL: absAttr(img, 'src'), url });
    }

    results.push({
      id,
      title: text(titleLink),
      auctioneer,
      auctioneerLogoURL: absAttr(logo, 'src'),
      location,
      phone,
      categories,
      itemCount,
      closingLabel: firstText(timer, 'small b'),
      closingDateText,
      closesAt,
      status: firstText(timer, '[class*="auction-status"]'),
      shipping: attr(panel.querySelector('i[class*="bi-truck"]'), 'title'),
      onlinePayment: panel.querySelector('i[title*="Online Payment"]') !== null,
      previews,
      url: `${BASE_URL}/auction/${id}`,
    });
  }
  return results;
}

/** "/auction/67054" → 67054 (ignores lot links). */
export function auctionIdFromHref(href: string | undefined): number | undefined {
  return matchInt(href, /\/auction\/([0-9]+)(?:[?#].*)?$/);
}

/** Text of the element that holds an `<i class="<icon>">` marker. */
export function iconRowText(root: HTMLElement, icon: string): string | undefined {
  return nonEmpty(text(root.querySelector(`i.${icon}`)?.parentNode));
}

/** "Current Bid $6.00 - Matrix Chest Press" → ["$6.00", "Matrix Chest Press"] */
export function splitPreviewCaption(caption: string, fallback: string): [string | undefined, string] {
  const c = cleaned(caption);
  const dash = c.indexOf(' - ');
  if (!c.startsWith('Current Bid') || dash < 0) return [undefined, nonEmpty(cleaned(fallback)) ?? c];
  const bid = cleaned(c.slice(0, dash).replace('Current Bid', ''));
  return [nonEmpty(bid), cleaned(c.slice(dash + 3))];
}
