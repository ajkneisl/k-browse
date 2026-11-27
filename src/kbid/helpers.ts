import { HTMLElement, Node, NodeType, TextNode } from 'node-html-parser';

export const BASE_URL = 'https://www.k-bid.com';

// MARK: - Strings

/** Collapses whitespace (including non-breaking spaces) and trims. */
export function cleaned(s: string): string {
  return s.replace(/ /g, ' ').replace(/\s+/g, ' ').trim();
}

export function nonEmpty(s: string | undefined | null): string | undefined {
  return s ? s : undefined;
}

/** Case-insensitive prefix strip, then clean. Leaves the string alone when the prefix is missing. */
export function removingPrefix(s: string, prefix: string): string {
  return s.toLowerCase().startsWith(prefix.toLowerCase()) ? cleaned(s.slice(prefix.length)) : s;
}

/** First integer found in the string ("273 Items" → 273). */
export function firstInt(s: string | undefined): number | undefined {
  const m = s?.match(/[0-9][0-9,]*/);
  return m ? parseInt(m[0].replace(/,/g, ''), 10) : undefined;
}

/** Capture group `group` of the first match, or undefined. */
export function firstMatch(s: string | undefined, pattern: RegExp, group = 1): string | undefined {
  return s?.match(pattern)?.[group];
}

export function matchInt(s: string | undefined, pattern: RegExp): number | undefined {
  const m = firstMatch(s, pattern);
  return m === undefined ? undefined : parseInt(m, 10);
}

/** Resolves an href or src against k-bid.com. */
export function absolutize(raw: string | undefined): string | undefined {
  const href = raw?.trim();
  if (!href) return undefined;
  if (/^https?:\/\//i.test(href)) return href;
  if (href.startsWith('//')) return 'https:' + href;
  if (href.startsWith('/')) return BASE_URL + href;
  return `${BASE_URL}/${href}`;
}

/** The path of a URL ("https://www.k-bid.com/auction/1?x" → "/auction/1"). */
export function urlPath(url: string): string {
  return url.replace(/^[a-z]+:\/\/[^/]+/i, '').replace(/[?#].*$/, '') || '/';
}

// MARK: - Element helpers

export function text(el: HTMLElement | null | undefined): string {
  return el ? cleaned(el.text) : '';
}

/** Trimmed text of the first match, or undefined if missing/empty. */
export function firstText(root: HTMLElement | null | undefined, css: string): string | undefined {
  return nonEmpty(text(root?.querySelector(css)));
}

export function attr(el: HTMLElement | null | undefined, name: string): string | undefined {
  const v = el?.getAttribute(name);
  return v === undefined ? undefined : nonEmpty(cleaned(v));
}

export function absAttr(el: HTMLElement | null | undefined, name = 'href'): string | undefined {
  return absolutize(el?.getAttribute(name));
}

const PARAGRAPH = new Set(['p', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'table', 'ul', 'ol']);
const LINE = new Set(['div', 'li', 'tr', 'section', 'article']);
const SKIP = new Set(['script', 'style', 'noscript', 'button']);

/** Converts an HTML fragment into readable plain text, keeping paragraph and list structure. */
export function readableText(root: HTMLElement): string {
  let out = '';
  const newline = (count: number) => {
    // A block right after a bullet (<li><p>…) stays on the bullet's line.
    if (out.endsWith('• ')) return;
    out = out.replace(/ +$/, '');
    if (!out) return;
    const existing = out.length - out.replace(/\n+$/, '').length;
    if (existing < count) out += '\n'.repeat(count - existing);
  };
  const walk = (node: Node) => {
    if (node.nodeType === NodeType.TEXT_NODE) {
      // Source whitespace (including newlines) collapses like a browser's; structure comes from tags.
      let t = (node as TextNode).text.replace(/[ \t\r\n\f]+/g, ' ').replace(/ /g, ' ');
      if (!out || out.endsWith('\n')) t = t.replace(/^ +/, '');
      if (out.endsWith(' ') && t.startsWith(' ')) t = t.slice(1);
      out += t;
      return;
    }
    if (node.nodeType !== NodeType.ELEMENT_NODE) return;
    const el = node as HTMLElement;
    const tag = el.tagName?.toLowerCase() ?? '';
    if (SKIP.has(tag)) return;
    if (tag === 'br') {
      newline(1);
      return;
    }
    const paragraph = PARAGRAPH.has(tag);
    const line = LINE.has(tag);
    if (paragraph) newline(2);
    else if (line) newline(1);
    if (tag === 'li') out += '• ';
    for (const child of el.childNodes) walk(child);
    if (tag === 'td' || tag === 'th') out += '  ';
    if (paragraph) newline(2);
    else if (line) newline(1);
  };
  walk(root);
  return out
    .split('\n')
    .map((l) => l.replace(/[ \t]+/g, ' ').trim())
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

// MARK: - Time parsing

/**
 * Parses K-BID countdown text into seconds: "3d 20h 53m" and "12m 4s", or the clock form
 * "18:27:40" (h:mm:ss) / "4:05" (m:ss) that lots switch to in their last day.
 * Returns undefined for non-countdown text like "Closed" or "Lot is Closed".
 */
export function secondsFromCountdown(s: string | undefined): number | undefined {
  if (!s) return undefined;
  const clock = s.trim().match(/^(?:([0-9]+):)?([0-9]{1,2}):([0-9]{2})$/);
  if (clock) return (clock[1] ? parseInt(clock[1], 10) * 3_600 : 0) + parseInt(clock[2], 10) * 60 + parseInt(clock[3], 10);
  const matches = [...s.matchAll(/([0-9]+)\s*([dhms])\b/gi)];
  if (matches.length === 0) return undefined;
  const unit: Record<string, number> = { d: 86_400, h: 3_600, m: 60, s: 1 };
  return matches.reduce((total, m) => total + parseInt(m[1], 10) * unit[m[2].toLowerCase()], 0);
}

export function isClosedText(s: string | undefined): boolean {
  return !!s && /closed/i.test(s) && secondsFromCountdown(s) === undefined;
}

const ZONES: Record<string, number> = {
  EST: -300, EDT: -240, CST: -360, CDT: -300, MST: -420, MDT: -360, PST: -480, PDT: -420,
};

/** Minutes east of UTC from a hint like "-06:00 UTC / CST". */
function offsetFromHint(hint: string | undefined): number | undefined {
  const m = hint?.match(/([+-])([0-9]{2}):([0-9]{2})/);
  if (!m) return undefined;
  return (parseInt(m[2], 10) * 60 + parseInt(m[3], 10)) * (m[1] === '-' ? -1 : 1);
}

function offsetFromAbbreviation(s: string): number | undefined {
  const abbr = firstMatch(s, /\b([CEMP][SD]T)\b/);
  return abbr ? ZONES[abbr] : undefined;
}

/** US Central time offset (minutes) for a local wall-clock time, following US DST rules. */
function chicagoOffset(year: number, month: number, day: number, hour: number): number {
  const nthSunday = (m: number, n: number) => {
    const first = new Date(Date.UTC(year, m, 1)).getUTCDay();
    return 1 + ((7 - first) % 7) + (n - 1) * 7;
  };
  const dstStart = [2, nthSunday(2, 2)]; // second Sunday of March
  const dstEnd = [10, nthSunday(10, 1)]; // first Sunday of November
  const key = month * 10_000 + day * 100 + hour;
  const inDST = key >= dstStart[0] * 10_000 + dstStart[1] * 100 + 2 && key < dstEnd[0] * 10_000 + dstEnd[1] * 100 + 2;
  return inDST ? -300 : -360;
}

function wallClockToEpoch(
  year: number, month: number, day: number, hour: number, minute: number, offset: number | undefined,
): number {
  const off = offset ?? chicagoOffset(year, month, day, hour);
  return Date.UTC(year, month, day, hour, minute) - off * 60_000;
}

function to24h(hour: number, ampm: string): number {
  const pm = ampm.toLowerCase() === 'pm';
  return (hour % 12) + (pm ? 12 : 0);
}

/** Parses "11/30/2026 07:00 pm" using a UTC offset string like "-06:00 UTC / CST". */
export function dateFromSlashFormat(s: string | undefined, offsetHint?: string): number | undefined {
  const m = s?.match(/([0-9]{1,2})\/([0-9]{1,2})\/([0-9]{4})\s+([0-9]{1,2}):([0-9]{2})\s*([ap]m)/i);
  if (!m || !s) return undefined;
  const offset = offsetFromHint(offsetHint) ?? offsetFromAbbreviation(s);
  return wallClockToEpoch(+m[3], +m[1] - 1, +m[2], to24h(+m[4], m[6]), +m[5], offset);
}

const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];

/** Parses "Mon, Nov 30, 2026 7:00pm CST". */
export function dateFromLongFormat(s: string | undefined): number | undefined {
  const m = s?.match(/([A-Za-z]{3}) ([0-9]{1,2}), ([0-9]{4}) ([0-9]{1,2}):([0-9]{2})\s*([ap]m)/i);
  if (!m || !s) return undefined;
  const month = MONTHS.indexOf(m[1].toLowerCase());
  if (month < 0) return undefined;
  return wallClockToEpoch(+m[3], month, +m[2], to24h(+m[4], m[6]), +m[5], offsetFromAbbreviation(s));
}
