/// <reference types="node" />
/// <reference types="jest" />
import { readFileSync } from 'fs';
import { join } from 'path';

import { parseAuctionList } from './auction-list-parser';
import { isClosedText, secondsFromCountdown } from './helpers';
import { parseLotDetail } from './lot-detail-parser';
import { parseLotList } from './lot-list-parser';
import { fullImageURL, mediumImageURL } from './models';

/** Real k-bid.com pages captured on 2026-11-26. */
const FIXTURES = join(__dirname, 'fixtures');
const fixture = (name: string) => readFileSync(join(FIXTURES, `${name}.html`), 'utf8');

const fetchedAt = 1_795_000_000_000;

describe('auction list', () => {
  it('parses the active auction list', () => {
    const auctions = parseAuctionList(fixture('auction_list'), fetchedAt);
    expect(auctions.length).toBeGreaterThanOrEqual(40);
    expect(new Set(auctions.map((a) => a.id)).size).toBe(auctions.length);

    const gym = auctions.find((a) => a.id === 67054)!;
    expect(gym.title.startsWith('Whiteford HUGE Gym Auction')).toBe(true);
    expect(gym.auctioneer).toBe('Whiteford Auction Services');
    expect(gym.location).toBe('7176 University Ave, Fridley, MN 55432');
    expect(gym.phone).toBe('612-590-3748');
    expect(gym.itemCount).toBe(273);
    expect(gym.closingLabel).toBe('Begins Closing Monday');
    expect(gym.closingDateText).toBe('11/30/2026 07:00 pm');
    expect(gym.status).toBe('Active');
    expect(gym.onlinePayment).toBe(true);
    expect(gym.auctioneerLogoURL).toMatch(/^https:\/\/k-img\.k-bid\.com\//);
    // "3d 20h 53m" from fetch time
    expect(gym.closesAt).toBe(fetchedAt + (3 * 86_400 + 20 * 3_600 + 53 * 60) * 1000);

    expect(gym.previews).toHaveLength(5); // the 6th slide repeats lot 5
    expect(gym.previews[0]).toMatchObject({
      title: 'Matrix Chest Press',
      currentBid: '$6.00',
      url: 'https://www.k-bid.com/auction/67054/item/1?offset=1',
    });
  });
});

describe('lot list', () => {
  it('parses auction lots and header', () => {
    const page = parseLotList(fixture('auction_active'), 1, true, fetchedAt);
    expect(page.lots.length).toBeGreaterThanOrEqual(40);
    expect(page.hasNextPage).toBe(true);
    expect(page.totalPages).toBe(6);

    const lot = page.lots[0];
    expect(lot).toMatchObject({
      id: 6647244,
      auctionId: 67054,
      lotNumber: '1',
      title: 'Matrix Chest Press',
      currentBid: '$6.00',
      nextRequiredBid: '$7.00',
      highBidder: '#339238',
      timeRemainingText: '3d 20h 53m',
      isClosed: false,
      category: 'Sporting Goods & Hobbies > Exercise/Fitness',
    });
    expect(lot.imageURL).toContain('M_36501402.jpg');
    expect(fullImageURL(lot.imageURL)).toBe('https://k-img.k-bid.com/67054/36501402.jpg?v=1792090508');

    const header = page.header!;
    expect(header.id).toBe(67054);
    expect(header.auctioneer).toBe('Whiteford Auction Services');
    expect(header.location).toBe('7176 University Ave, Fridley, MN 55432');
    expect(header.status).toBe('Active');
    expect(header.categories.map((c) => c.id)).toEqual([51, 86]);
    expect(header.categories[0]).toEqual({ id: 51, name: 'Exercise/Fitness', count: 271 });
    // 11/30/2026 07:00 pm at UTC-6
    expect(header.closesAt).toBe(Date.parse('2026-12-01T01:00:00Z'));
  });

  it('parses closed auction lots', () => {
    const page = parseLotList(fixture('auction_closed'), 1, true, fetchedAt);
    expect(page.lots[0]).toMatchObject({ isClosed: true, currentBid: '$9,400.50', timeRemainingText: 'Lot is Closed' });
    expect(page.header?.status).toBe('Closed');
  });

  it('parses search results', () => {
    const page = parseLotList(fixture('search'), 1, false, fetchedAt);
    expect(page.lots.length).toBeGreaterThan(10);
    expect(page.hasNextPage).toBe(true);
    expect(page.lots.every((l) => l.auctionId > 0 && l.title.length > 0)).toBe(true);
    // Search results have an extra auction row before the bidding row.
    const first = page.lots[0];
    expect(first).toMatchObject({
      id: 6750407,
      auctionId: 67600,
      lotNumber: '438',
      currentBid: '$5.00',
      nextRequiredBid: '$6.00',
    });
    expect(first.imageURL).toBeDefined();
    expect(first.closesAt).toBeDefined();
    expect(page.lots.every((l) => l.currentBid !== undefined)).toBe(true);
  });
});

describe('lot detail', () => {
  it('parses an active lot', () => {
    const url = 'https://www.k-bid.com/auction/67054/item/1?offset=1';
    const lot = parseLotDetail(fixture('lot_active'), url, fetchedAt);
    expect(lot).toMatchObject({
      id: 6647244,
      auctionId: 67054,
      title: 'Matrix Chest Press',
      lotNumber: '1',
      auctioneer: 'Whiteford Auction Services',
      currentBid: '$6.00',
      nextRequiredBid: '$7.00',
      highBidder: '#339238',
      bidCount: 2,
      timeRemainingText: '3d 20h 53m',
      scheduledCloseText: 'Mon, Nov 30, 2026 7:00pm CST',
      isClosed: false,
      location: '7176 University Ave, Fridley, MN 55432',
      phone: '612-590-3748',
      category: 'Sporting Goods & Hobbies > Exercise/Fitness',
      shipping: 'No Shipping',
      onlinePayment: true,
    });
    expect(lot.auctionTitle?.startsWith('Whiteford HUGE Gym Auction')).toBe(true);
    expect(lot.auctionTitle).not.toContain('Click to View');
    expect(lot.images).toHaveLength(11);
    expect(lot.images[0].full).toBe('https://k-img.k-bid.com/67054/36501402.jpg?v=1792090508');
    expect(mediumImageURL(lot.images[0].full)).toBe('https://k-img.k-bid.com/67054/M_36501402.jpg?v=1792090508');
    expect(lot.descriptionText.startsWith('Matrix Chest Press. Approximately')).toBe(true);
    expect(lot.descriptionText).not.toContain('Lot Description:');
    expect(lot.bidHistory).toEqual([
      { bidder: '#339238', time: 'Nov 22 01:51pm', amount: '$6.00' },
      { bidder: '#293617', time: 'Nov 16 02:14pm', amount: '$5.00' },
    ]);
    expect(lot.schedule.map((s) => s.title)).toEqual(['Inspection', 'Auction Closing', 'Removal']);
    expect(lot.schedule[0].entries[0]).toEqual({ date: 'Fri, Nov 20, 2026', time: '03:00 pm - 05:30 pm' });
    expect(lot.schedule[2].note).toBe('Removals are by appointment within the schedule above.');
    expect(lot.increments[0]).toEqual({ range: '$0.01 – $75.00', increment: '$1.00' });
    expect(lot.sections.map((s) => s.title)).toContain('Terms');
    expect(lot.auctionInfo).toContain('IMPORTANT AUCTION INFORMATION');
    expect(lot.auctionInfo).toContain('• All titled assets must be picked up');
    expect(lot.auctionInfo).not.toContain('•\n');
    expect(lot.nextLotURL).toBe('https://www.k-bid.com/auction/67054/item/2?offset=2');
    expect(lot.previousLotURL).toBeUndefined();
  });

  it('parses a closed lot', () => {
    const url = 'https://www.k-bid.com/auction/67516/item/1?offset=1';
    const lot = parseLotDetail(fixture('lot_closed'), url, fetchedAt);
    expect(lot.isClosed).toBe(true);
    expect(lot.timeRemainingText).toBe('Closed');
    expect(lot.bidCount).toBe(22);
    expect(lot.descriptionText).toContain('VIN:');
    // Thu, Nov 26, 2026 8:30pm CST
    expect(lot.closesAt).toBe(Date.parse('2026-11-27T02:30:00Z'));
  });
});

describe('time parsing', () => {
  it('parses countdowns', () => {
    expect(secondsFromCountdown('3d 20h 53m')).toBe(334_380);
    expect(secondsFromCountdown('12m 4s')).toBe(724);
    expect(secondsFromCountdown('18:27:40')).toBe(66_460);
    expect(secondsFromCountdown(' 4:05 ')).toBe(245);
    expect(secondsFromCountdown('Lot is Closed')).toBeUndefined();
    expect(isClosedText('Closed')).toBe(true);
    expect(isClosedText('3d 20h')).toBe(false);
  });
});
