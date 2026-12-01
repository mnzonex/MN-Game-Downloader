import axios from 'axios';
import * as cheerio from 'cheerio';
import { GameItem, GameDownloadOption } from '../types';

// Use only FitGirl's canonical site. fitgirl.ru is a different, unrelated shop.
const FITGIRL_BASE = 'https://fitgirl-repacks.site';

const DEFAULT_HEADERS = {
  'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
  'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,image/apng,*/*;q=0.8',
  'Accept-Language': 'en-US,en;q=0.9',
  'Accept-Encoding': 'gzip, deflate, br',
};

// Fail clearly when the canonical source is unavailable; never substitute a lookalike domain.
async function robustGet(path: string, timeout = 14000): Promise<any> {
  const url = new URL(path, FITGIRL_BASE);
  if (url.protocol !== 'https:' || url.hostname !== 'fitgirl-repacks.site') {
    throw new Error('Refusing a non-canonical FitGirl URL.');
  }
  try {
    const res = await axios.get(url.toString(), { headers: DEFAULT_HEADERS, timeout });
    if (res?.data) return res;
    throw new Error('The FitGirl page was empty.');
  } catch (error: any) {
    throw new Error(`Could not reach FitGirl Repacks (${error.code || error.response?.status || error.message}).`);
  }
}

function canonicalGameUrl(href: string): string | null {
  try {
    const url = new URL(href, FITGIRL_BASE);
    return url.protocol === 'https:' && url.hostname === 'fitgirl-repacks.site' ? url.toString() : null;
  } catch { return null; }
}

function hasNextArchivePage($: any, articleCount: number): boolean {
  const nextHref = $('a.next.page-numbers, .nav-links a.next, .navigation a.next, a[rel="next"], link[rel="next"], .pagination a.next')
    .first().attr('href') || '';
  if (nextHref && canonicalGameUrl(nextHref)) return true;

  const currentPage = Number.parseInt($('.page-numbers.current').first().text().trim(), 10);
  const numericPages = $('.page-numbers').map((_, element) => Number.parseInt($(element).text().trim(), 10))
    .get().filter((value: number) => Number.isFinite(value) && value > 0);
  if (Number.isFinite(currentPage) && currentPage > 0 && numericPages.length > 0) {
    return currentPage < Math.max(...numericPages);
  }

  // FitGirl normally renders ten posts per archive page. This fallback is used
  // only when the theme omits all pagination controls.
  return articleCount >= 10;
}

const FITGIRL_FILTER_TAGS: Record<string, string[]> = {
  multiplayer: ['multiplayer-only'],
  shooter: ['shooter', 'shoot-em-up'],
  survival: ['survival'],
  'open-world': ['open-world'],
  rpg: ['rpg', 'action-rpg'],
  racing: ['racing'],
  horror: ['horror'],
  strategy: ['strategy'],
  simulation: ['simulation'],
  sports: ['sports'],
  adventure: ['adventure'],
  action: ['action'],
};

export async function fetchFitGirlPopularPage(page: number = 1): Promise<{ games: GameItem[]; page: number; hasMore: boolean }> {
  try {
    const games: GameItem[] = [];

    if (page === 1) {
      let popRes: any = null;
      try { popRes = await robustGet('/pop-repacks/'); }
      catch (error: any) { console.warn('[FitGirl] Popular page unavailable; trying the official homepage:', error.message); }
      if (popRes && popRes.data) {
        const $ = cheerio.load(popRes.data);
        $('.entry-content a').each((_, a) => {
          const href = canonicalGameUrl($(a).attr('href') || '');
          if (!href) return;
          const title = $(a).attr('title') || $(a).find('img').attr('alt') || '';
          const cover = $(a).find('img').attr('src') || '';

          if (title) {
            const cleanId = `fg-${href.replace(/[^a-zA-Z0-9]/g, '')}`;
            const cleanTitle = title.replace(/^(?:Repack\s*:\s*|FitGirl\s*:\s*)/i, '').trim();

            if (!games.some(g => g.siteUrl === href)) {
              games.push({
                id: cleanId,
                title: cleanTitle,
                cover,
                size: 'Repack',
                repackSizeStr: 'Repack',
                repacker: 'FitGirl Repacks',
                siteBadge: 'FITGIRL',
                siteUrl: href,
                category: 'Lossless Repack',
                description: 'Click to load full game details and torrent download.',
                releaseDate: '',
                screenshots: cover ? [cover] : [],
                downloads: []
              });
            }
          }
        });
      }

      if (games.length > 0) {
        const coverPromises = games.slice(0, 20).map(async (game) => {
          if (!game.cover && game.siteUrl) {
            try {
              const detailRes = await robustGet(game.siteUrl, 6000);
              if (detailRes && detailRes.data) {
                const $detail = cheerio.load(detailRes.data);
                const detailCover = $detail('.entry-content img').first().attr('src') || '';
                if (detailCover) {
                  game.cover = detailCover;
                  game.screenshots = [detailCover];
                }
              }
            } catch { /* ignore */ }
          }
        });
        await Promise.allSettled(coverPromises);
        // The popular-repacks page is a curated first batch. Continue with
        // the normal chronological archive when the user reaches its end.
        return { games, page, hasMore: true };
      }
    }

    // Page-by-page fallback
    const targetPath = page === 1 ? '/' : `/page/${page}/`;
    const res = await robustGet(targetPath);
    if (!res || !res.data) throw new Error('The official FitGirl homepage returned no content.');

    const $ = cheerio.load(res.data);
    const articles = $('article.post');

    for (let i = 0; i < articles.length; i++) {
      const el = articles[i];
      const titleEl = $(el).find('.entry-title a');
      const title = titleEl.text().trim();
      const siteUrl = canonicalGameUrl(titleEl.attr('href') || '');
      const cover = $(el).find('.entry-content img').first().attr('src') || '';

      if (!title || !siteUrl || title.toLowerCase().includes('digest') || title.toLowerCase().includes('upcoming repacks')) {
        continue;
      }

      const text = $(el).find('.entry-content').text();
      const features = $(el).find('a[rel~="tag"], .tags-links a, .entry-tags a, .tag-links a, .post-tags a')
        .map((_, tag) => $(tag).text().replace(/\s+/g, ' ').trim()).get().filter(Boolean);
      let repackSizeStr = '';
      let originalSizeStr = '';
      const repackMatch = text.match(/Repack Size:\s*(?:from\s*)?([0-9.]+\s*(?:GB|MB|TB))/i);
      const originalMatch = text.match(/Original Size:\s*([0-9.]+\s*(?:GB|MB|TB))/i);
      if (repackMatch) repackSizeStr = repackMatch[1];
      if (originalMatch) originalSizeStr = originalMatch[1];

      const cleanId = `fg-${siteUrl.replace(/[^a-zA-Z0-9]/g, '')}`;

      games.push({
        id: cleanId,
        title: title.replace(/^(?:Repack\s*:\s*|FitGirl\s*:\s*)/i, '').trim(),
        cover,
        size: repackSizeStr || originalSizeStr || 'Repack',
        repackSizeStr,
        originalSizeStr,
        repacker: 'FitGirl Repacks',
        siteBadge: 'FITGIRL',
        siteUrl,
        category: 'Lossless Repack',
        features,
        description: text.slice(0, 500) + '...',
        releaseDate: '',
        screenshots: cover ? [cover] : [],
        downloads: []
      });
    }

    if (!games.length) throw new Error('FitGirl responded, but its game list could not be read. The site layout may have changed.');
    return { games, page, hasMore: hasNextArchivePage($, articles.length) };
  } catch (err) {
    console.error('Error fetching FitGirl popular feed:', err);
    throw err;
  }
}

export async function fetchFitGirlPopular(page: number = 1): Promise<GameItem[]> {
  return (await fetchFitGirlPopularPage(page)).games;
}

export async function searchFitGirlPage(query: string, page: number = 1): Promise<{ games: GameItem[]; page: number; hasMore: boolean }> {
  if (!query || !query.trim()) {
    return fetchFitGirlPopularPage(page);
  }

  try {
    const searchPath = page === 1
      ? `/?s=${encodeURIComponent(query.trim())}`
      : `/page/${page}/?s=${encodeURIComponent(query.trim())}`;
    const res = await robustGet(searchPath);
    if (!res || !res.data) return { games: [], page, hasMore: false };

    const $ = cheerio.load(res.data);
    const games: GameItem[] = [];

    const articles = $('article');

    for (let i = 0; i < articles.length; i++) {
      const el = articles[i];
      const titleEl = $(el).find('.entry-title a');
      const title = titleEl.text().trim();
      const siteUrl = canonicalGameUrl(titleEl.attr('href') || '');
      
      let cover = $(el).find('img').first().attr('src') || $(el).find('img').first().attr('data-src') || '';

      if (!title || !siteUrl || title.toLowerCase().includes('digest') || title.toLowerCase().includes('upcoming repacks')) {
        continue;
      }

      const text = $(el).find('.entry-summary, .entry-content').text();
      const features = $(el).find('a[rel~="tag"], .tags-links a, .entry-tags a, .tag-links a, .post-tags a')
        .map((_, tag) => $(tag).text().replace(/\s+/g, ' ').trim()).get().filter(Boolean);
      let repackSizeStr = '';
      let originalSizeStr = '';
      const repackMatch = text.match(/Repack Size:\s*(?:from\s*)?([0-9.]+\s*(?:GB|MB|TB))/i);
      const originalMatch = text.match(/Original Size:\s*([0-9.]+\s*(?:GB|MB|TB))/i);
      if (repackMatch) repackSizeStr = repackMatch[1];
      if (originalMatch) originalSizeStr = originalMatch[1];

      const cleanId = `fg-${siteUrl.replace(/[^a-zA-Z0-9]/g, '')}`;

      games.push({
        id: cleanId,
        title: title.replace(/^(?:Repack\s*:\s*|FitGirl\s*:\s*)/i, '').trim(),
        cover,
        size: repackSizeStr || originalSizeStr || 'Repack',
        repackSizeStr,
        originalSizeStr,
        repacker: 'FitGirl Repacks',
        siteBadge: 'FITGIRL',
        siteUrl,
        category: 'Lossless Repack',
        features,
        description: text.slice(0, 500) + '...',
        releaseDate: '',
        screenshots: cover ? [cover] : [],
        downloads: []
      });
    }

    const coverPromises = games.slice(0, 20).map(async (game) => {
      if (!game.cover && game.siteUrl) {
        try {
          const detailRes = await robustGet(game.siteUrl, 6000);
          if (detailRes && detailRes.data) {
            const $detail = cheerio.load(detailRes.data);
            const detailCover = $detail('.entry-content img').first().attr('src') || '';
            if (detailCover) {
              game.cover = detailCover;
              game.screenshots = [detailCover];
            }
          }
        } catch { /* ignore */ }
      }
    });

    await Promise.allSettled(coverPromises);
    return { games, page, hasMore: hasNextArchivePage($, articles.length) };
  } catch (err) {
    console.error('Error searching FitGirl:', err);
    throw err;
  }
}

export async function searchFitGirl(query: string, page: number = 1): Promise<GameItem[]> {
  return (await searchFitGirlPage(query, page)).games;
}


export async function fetchFitGirlCategoryGames(
  selectedFilters: string[],
  page: number = 1,
  query: string = '',
): Promise<{ games: GameItem[]; page: number; hasMore: boolean }> {
  const slugs = Array.from(new Set(
    selectedFilters.flatMap((filter) => FITGIRL_FILTER_TAGS[filter] || [])
  ));
  if (slugs.length === 0) {
    throw new Error('Select at least one supported FitGirl category.');
  }

  const loaders: Array<() => Promise<{ games: GameItem[]; hasMore: boolean; slug: string }>> =
    slugs.map((slug) => async () => {
    const archivePath = page > 1
      ? '/tag/' + slug + '/page/' + page + '/'
      : '/tag/' + slug + '/';
    const querySuffix = query.trim() ? '?s=' + encodeURIComponent(query.trim().slice(0, 100)) : '';
    const response = await robustGet(archivePath + querySuffix, 20000);
    const $ = cheerio.load(response.data);
    const articles = $('article.post');
    const games: GameItem[] = [];

    for (let index = 0; index < articles.length; index++) {
      const article = articles[index];
      const titleLink = $(article).find('.entry-title a').first();
      const rawTitle = titleLink.text().trim();
      const siteUrl = canonicalGameUrl(titleLink.attr('href') || '');
      if (!rawTitle || !siteUrl || /\b(?:digest|upcoming repacks)\b/i.test(rawTitle)) continue;

      const text = $(article).find('.entry-summary, .entry-content').text();
      const features = Array.from(new Set(
        $(article).find('a[rel~="tag"], .tags-links a, .entry-tags a, .tag-links a, .post-tags a')
          .map((_, tag) => $(tag).text().replace(/\s+/g, ' ').trim()).get().filter(Boolean)
      ));
      const cover = $(article).find('.entry-content img').first().attr('src')
        || $(article).find('img').first().attr('data-src')
        || $(article).find('img').first().attr('src')
        || '';
      const repackSize = text.match(/Repack Size:\s*(?:from\s*)?([0-9.]+\s*(?:GB|MB|TB))/i)?.[1] || '';
      const originalSize = text.match(/Original Size:\s*([0-9.]+\s*(?:GB|MB|TB))/i)?.[1] || '';

      games.push({
        id: 'fg-' + siteUrl.replace(/[^a-zA-Z0-9]/g, ''),
        title: rawTitle.replace(/^(?:Repack\s*:\s*|FitGirl\s*:\s*)/i, '').trim(),
        cover,
        size: repackSize || originalSize || 'Repack',
        repackSizeStr: repackSize,
        originalSizeStr: originalSize,
        repacker: 'FitGirl Repacks',
        siteBadge: 'FITGIRL',
        siteUrl,
        category: 'Lossless Repack',
        features,
        description: text.slice(0, 500),
        releaseDate: '',
        screenshots: cover ? [cover] : [],
        downloads: [],
      });
    }

    return { games, hasMore: hasNextArchivePage($, articles.length), slug };
  });

  // FitGirl does not expose a general "Multiplayer" tag archive. Supplement
  // its Multiplayer-only tag with title search so games such as Euro Truck
  // Simulator 2 (whose title explicitly includes Multiplayer) are not missed.
  if (selectedFilters.includes('multiplayer')) {
    loaders.push(async () => {
      const searchResults = await searchFitGirlPage(query.trim() || 'multiplayer', page);
      return { ...searchResults, slug: 'multiplayer-search' };
    });
  }

  // Keep upstream requests bounded when a user selects many categories.
  // This avoids hammering FitGirl with a dozen simultaneous archive fetches.
  const results: PromiseSettledResult<{ games: GameItem[]; hasMore: boolean; slug: string }>[] = [];
  for (let offset = 0; offset < loaders.length; offset += 3) {
    const batch = await Promise.allSettled(loaders.slice(offset, offset + 3).map((load) => load()));
    results.push(...batch);
  }
  const successful = results
    .filter((result): result is PromiseFulfilledResult<{ games: GameItem[]; hasMore: boolean; slug: string }> => result.status === 'fulfilled')
    .map((result) => result.value);
  if (successful.length === 0) {
    const firstFailure = results.find((result): result is PromiseRejectedResult => result.status === 'rejected');
    throw firstFailure?.reason || new Error('The selected FitGirl category archives are unavailable.');
  }

  const unique = new Map<string, GameItem>();
  for (const result of successful) {
    for (const game of result.games) {
      if (!unique.has(game.id)) unique.set(game.id, game);
    }
  }

  return {
    games: Array.from(unique.values()),
    page,
    hasMore: successful.some((result) => result.hasMore),
  };
}

export async function fetchFitGirlGameDetails(siteUrl: string): Promise<{
  downloads: GameDownloadOption[];
  partsCount: number;
  description: string;
  repackSizeStr: string;
  originalSizeStr: string;
  cover: string;
  screenshots: string[];
  features: string[];
}> {
  try {
    const res = await robustGet(siteUrl, 15000);
    if (!res || !res.data) {
      return { downloads: [], partsCount: 0, description: 'Could not load game page. Check your connection.', repackSizeStr: '', originalSizeStr: '', cover: '', screenshots: [], features: [] };
    }

    const $ = cheerio.load(res.data);
    const downloads: GameDownloadOption[] = [];

    const cover = $('.entry-content img').first().attr('src') || '';
    const fullText = $('.entry-content').text();
    const features = Array.from(new Set([
      ...$('.entry-content a[rel~="tag"], .tags-links a, .entry-tags a, .tag-links a, .post-tags a')
        .map((_, tag) => $(tag).text().replace(/\s+/g, ' ').trim()).get(),
      ...$('meta[property="article:tag"]').map((_, tag) => $(tag).attr('content') || '').get(),
    ].filter(Boolean))).slice(0, 24);

    let repackSizeStr = '';
    let originalSizeStr = '';
    const repackMatch = fullText.match(/Repack Size:\s*(?:from\s*)?([0-9.]+\s*(?:GB|MB|TB))/i);
    const originalMatch = fullText.match(/Original Size:\s*([0-9.]+\s*(?:GB|MB|TB))/i);
    if (repackMatch) repackSizeStr = repackMatch[1];
    if (originalMatch) originalSizeStr = originalMatch[1];

    const screenshots: string[] = [];
    $('.entry-content img').each((i, img) => {
      const src = $(img).attr('src');
      if (src && i > 0 && screenshots.length < 4) {
        screenshots.push(src);
      }
    });

    const torrentUrls: string[] = [];
    
    // First try to find explicit .torrent file links
    $('.entry-content a').each((_, a) => {
      const href = $(a).attr('href') || '';
      if (href.endsWith('.torrent')) {
        const cleanHref = href.replace(/&#038;/g, '&').replace(/&amp;/g, '&');
        torrentUrls.push(cleanHref);
      }
    });

    const magnetUrls: string[] = [];
    const regexMatch = res.data.match(/magnet:\?xt=urn:btih:[^"'\s<>]+/gi);
    if (regexMatch) {
      regexMatch.forEach((match: string) => {
        if (match && match.startsWith('magnet:?')) {
          const cleanMagnet = match.replace(/&#038;/g, '&').replace(/&amp;/g, '&');
          magnetUrls.push(cleanMagnet);
        }
      });
    }

    $('.entry-content a').each((_, a) => {
      const href = $(a).attr('href') || '';
      if (href.startsWith('magnet:?')) {
        const cleanHref = href.replace(/&#038;/g, '&').replace(/&amp;/g, '&');
        magnetUrls.push(cleanHref);
      }
    });

    if (torrentUrls.length > 0) {
      downloads.push({
        type: 'direct',
        label: `Direct .torrent File`,
        url: torrentUrls[0],
        speedEstimate: 'High Speed Torrent'
      });
    } else if (magnetUrls.length > 0) {
      downloads.push({
        type: 'direct',
        label: `Torrent Download`,
        url: magnetUrls[0],
        speedEstimate: 'High Speed Torrent'
      });
    }

    const descParagraphs: string[] = [];
    $('.entry-content p').each((_, p) => {
      const t = $(p).text().trim();
      if (t && !t.startsWith('Download') && !t.startsWith('Repack Features') && descParagraphs.length < 5) {
        descParagraphs.push(t);
      }
    });

    return {
      downloads,
      partsCount: magnetUrls.length > 0 ? 1 : 0,
      description: descParagraphs.join('\n\n') || fullText.slice(0, 800),
      repackSizeStr,
      originalSizeStr,
      cover,
      screenshots,
      features
    };
  } catch (err) {
    console.error('Error fetching FitGirl game details:', err);
    return {
      downloads: [],
      partsCount: 0,
      description: '',
      repackSizeStr: '',
      originalSizeStr: '',
      cover: '',
      screenshots: [],
      features: []
    };
  }
}