import type { Href } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import { Linking, Share } from 'react-native';

import { BASE_URL } from '@/kbid';

/**
 * App routes mirror k-bid.com paths (`/auction/<id>` and `/auction/<id>/item/<n>?offset=<k>`),
 * so a site URL becomes an in-app link by dropping the host.
 */
export function hrefFor(kbidURL: string): Href {
  return kbidURL.replace(/^https?:\/\/[^/]+/i, '') as Href;
}

export function auctionHref(id: number, title?: string): Href {
  return (title ? `/auction/${id}?title=${encodeURIComponent(title)}` : `/auction/${id}`) as Href;
}

/** Rebuilds the k-bid.com URL for a route's params. */
export function kbidURL(path: string, query: Record<string, string | string[] | undefined>): string {
  const params = Object.entries(query)
    .flatMap(([k, v]) => (v === undefined ? [] : [v].flat().map((x) => `${encodeURIComponent(k)}=${encodeURIComponent(x)}`)))
    .join('&');
  return `${BASE_URL}${path}${params ? `?${params}` : ''}`;
}

/** Opens a page in an in-app browser (Safari view controller / Custom Tabs). */
export function openInBrowser(url: string) {
  WebBrowser.openBrowserAsync(url).catch(() => Linking.openURL(url));
}

export function share(url: string, title?: string) {
  // iOS shares the URL as a link; Android only shares `message`.
  Share.share(process.env.EXPO_OS === 'ios' ? { url, title } : { message: url, title }).catch(() => {});
}

export function openMaps(address: string) {
  const q = encodeURIComponent(address);
  Linking.openURL(process.env.EXPO_OS === 'ios' ? `https://maps.apple.com/?q=${q}` : `geo:0,0?q=${q}`);
}

export function call(phone: string) {
  Linking.openURL(`tel:${phone.replace(/[^0-9+]/g, '')}`);
}
