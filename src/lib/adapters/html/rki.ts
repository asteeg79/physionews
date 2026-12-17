import * as cheerio from 'cheerio';
import type { RawNewsItem } from '../types';
import { DEFAULT_HEADERS, HtmlScraperAdapter } from './base';

/**
 * Ehrlicher User-Agent statt des Browser-Kennzeichners aus DEFAULT_HEADERS.
 * Seit dem 25.11.2026 sperrt rki.de den veralteten Chrome-120-Kennzeichner
 * auf der ganzen Website mit 403 (auch robots.txt), lässt einen ehrlich
 * benannten Abruf aber durch. robots.txt erlaubt die Pressemitteilungen.
 */
export const RKI_USER_AGENT = 'PhysioNews/1.0 (Nachrichtenübersicht für Physiotherapeuten)';

// Quelle: https://www.rki.de/DE/Aktuelles/Neuigkeiten-und-Presse/Meldungen-PM/...
// Struktur: <a href="/DE/Aktuelles/Neuigkeiten-und-Presse/Meldungen-PM/{slug}.html"> mit Teaser-Klassen
export class RkiAdapter extends HtmlScraperAdapter {
  readonly typeIdentifier = 'html:rki';

  protected requestHeaders(): Record<string, string> {
    return { ...DEFAULT_HEADERS, 'User-Agent': RKI_USER_AGENT };
  }

  parse($: ReturnType<typeof cheerio.load>, baseUrl: string): RawNewsItem[] {
    return this.collectListItems($, baseUrl, {
      itemSelector: 'a[href*="/Meldungen-PM/"]',
      rejectHref: [/-node\.html$/, /meldungen-pressemitteilungen-node/],
      titleSelector: 'h1, h2, h3, h4',
      minTitleLength: 15,
      scopeSelector: 'article, li, [class*="teaser"], [class*="news"]',
      summarySelector: 'p',
      summaryReject: ['[class*="meta"]'],
    });
  }
}
