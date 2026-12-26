import * as cheerio from 'cheerio';
import { config } from '../config.js';

export interface ExtractedPage {
  title: string | null;
  text: string;
  jsonLd: string | null;
}

/**
 * Fetch a URL and extract readable text + any JSON-LD structured data.
 * Recipe sites often embed schema.org Recipe JSON-LD — that's gold for the LLM.
 */
export async function fetchPage(url: string): Promise<ExtractedPage> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), config.fetchTimeoutMs);

  let html: string;
  try {
    const res = await fetch(url, {
      signal: controller.signal,
      headers: {
        'User-Agent':
          'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Safari/537.36',
        Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
        'Accept-Language': 'en-US,en;q=0.9',
      },
    });
    if (!res.ok) {
      throw new Error(`Fetch failed: ${res.status} ${res.statusText} for ${url}`);
    }
    html = await res.text();
  } finally {
    clearTimeout(timer);
  }

  return extractFromHtml(html, url);
}

/** Extract title, JSON-LD, and readable text from raw HTML. */
export function extractFromHtml(html: string, url: string): ExtractedPage {
  const $ = cheerio.load(html);

  // 1. Grab JSON-LD structured data (often contains the full recipe)
  const jsonLdParts: string[] = [];
  $('script[type="application/ld+json"]').each((_, el) => {
    const content = $(el).html();
    if (content) jsonLdParts.push(content.trim());
  });
  const jsonLd = jsonLdParts.length > 0 ? jsonLdParts.join('\n\n') : null;

  // 2. Title
  const title =
    $('meta[property="og:title"]').attr('content')?.trim() ||
    $('title').text().trim() ||
    null;

  // 3. Readable text — prefer recipe-specific containers, fall back to <main>/<article>/<body>
  // Remove noise elements
  $('script, style, noscript, iframe, svg, nav, header, footer, aside, form').remove();

  // Try common recipe selectors first
  let container: cheerio.Cheerio<any> | null = null;
  const selectors = [
    '[itemtype*="Recipe"]',
    '.recipe',
    '#recipe',
    '.tasty-recipes',
    'article',
    'main',
  ];
  for (const sel of selectors) {
    const el = $(sel).first();
    if (el.length > 0) {
      container = el;
      break;
    }
  }
  if (!container) container = $('body');

  // Preserve line structure: convert block elements to line breaks BEFORE
  // collapsing whitespace, so ingredient lists and steps keep their lines.
  const BLOCK = 'p, li, h1, h2, h3, h4, h5, h6, tr, div, section, blockquote, dt, dd, br';
  container.find(BLOCK).each((_, el) => {
    $(el).prepend('\n').append('\n');
  });

  let text = container.text();

  // Normalize: collapse spaces/tabs within each line, drop blank-line runs
  text = text
    .split('\n')
    .map((line) => line.replace(/[^\S\n]+/g, ' ').trim())
    .filter((line) => line.length > 0)
    .join('\n');

  // Truncate if huge
  if (text.length > config.maxPageChars) {
    text = text.slice(0, config.maxPageChars) + '\n\n[... truncated ...]';
  }

  return { title, text, jsonLd };
}
