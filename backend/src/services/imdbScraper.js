import axios from 'axios';
import * as cheerio from 'cheerio';

function createHttpClient() {
  const userAgent = process.env.IMDB_USER_AGENT || 'Mozilla/5.0';
  return axios.create({
    timeout: 30000,
    headers: {
      'User-Agent': userAgent,
      'Accept-Language': 'en-US,en;q=0.9',
      Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
    },
  });
}

function uniquePreserveOrder(arr) {
  const seen = new Set();
  const out = [];
  for (const x of arr) {
    if (!seen.has(x)) {
      seen.add(x);
      out.push(x);
    }
  }
  return out;
}

export function parseISODurationToMinutes(iso) {
  // Examples: PT142M, PT2H22M, PT2H, PT1H5M
  if (!iso || typeof iso !== 'string') return null;
  const match = iso.match(/^PT(?:(\d+)H)?(?:(\d+)M)?/);
  if (!match) return null;
  const hours = match[1] ? Number(match[1]) : 0;
  const mins = match[2] ? Number(match[2]) : 0;
  const total = hours * 60 + mins;
  return Number.isFinite(total) && total > 0 ? total : null;
}

export async function fetchTop250Ids() {
  const topUrl = process.env.IMDB_TOP_URL || 'https://www.imdb.com/chart/top/?ref_=nv_mv_250';
  const http = createHttpClient();

  const { data: html } = await http.get(topUrl);

  // Extract /title/tt1234567/ patterns in order
  const ids = [];
  const re = /\/title\/(tt\d{7,8})\//g;
  let m;
  while ((m = re.exec(html)) !== null) {
    ids.push(m[1]);
  }

  const unique = uniquePreserveOrder(ids);

  // The page contains other title links too; in practice, the Top 250 titles appear early.
  return unique.slice(0, 250);
}

function pickMovieLdJson($) {
  const scripts = $('script[type="application/ld+json"]').toArray();
  for (const el of scripts) {
    const raw = $(el).text()?.trim();
    if (!raw) continue;
    try {
      const parsed = JSON.parse(raw);
      const candidates = Array.isArray(parsed) ? parsed : [parsed];
      for (const obj of candidates) {
        const type = obj?.['@type'];
        const isMovie = type === 'Movie' || (Array.isArray(type) && type.includes('Movie'));
        if (isMovie) return obj;
      }
    } catch {
      // ignore
    }
  }
  return null;
}

export async function fetchMovieDetails(imdbId) {
  const http = createHttpClient();
  const url = `https://www.imdb.com/title/${imdbId}/`;

  const { data: html } = await http.get(url);
  const $ = cheerio.load(html);

  const ld = pickMovieLdJson($);
  if (!ld) {
    throw new Error(`Unable to parse movie details for ${imdbId}`);
  }

  const title = ld.name || null;
  const description = ld.description || '';
  const posterUrl = ld.image || '';
  const releaseDateStr = ld.datePublished || null;
  const durationIso = ld.duration || null;
  const duration = parseISODurationToMinutes(durationIso);

  const ratingValue = ld.aggregateRating?.ratingValue ?? null;
  const rating = ratingValue !== null ? Number(ratingValue) : null;

  const genresRaw = ld.genre ?? [];
  const genres = Array.isArray(genresRaw) ? genresRaw : genresRaw ? [genresRaw] : [];

  const releaseDate = releaseDateStr ? new Date(releaseDateStr) : null;

  return {
    imdbId,
    title: title || imdbId,
    description,
    rating: Number.isFinite(rating) ? rating : null,
    releaseDate: releaseDate && !Number.isNaN(releaseDate.getTime()) ? releaseDate : null,
    duration,
    posterUrl,
    genres,
  };
}

async function mapWithConcurrency(items, concurrency, mapper, onProgress) {
  const results = new Array(items.length);
  let nextIndex = 0;
  let done = 0;

  async function worker() {
    while (true) {
      const current = nextIndex;
      nextIndex += 1;
      if (current >= items.length) return;

      results[current] = await mapper(items[current], current);

      done += 1;
      if (typeof onProgress === 'function') {
        onProgress(done, items.length);
      }
    }
  }

  const workers = Array.from({ length: Math.max(1, concurrency) }, () => worker());
  await Promise.all(workers);
  return results;
}

export async function scrapeTop250Movies({ concurrency = 6, onProgress } = {}) {
  const ids = await fetchTop250Ids();

  const movies = await mapWithConcurrency(
    ids,
    concurrency,
    async (imdbId) => {
      try {
        const details = await fetchMovieDetails(imdbId);
        // small jitter can reduce being throttled
        await new Promise((r) => setTimeout(r, 120 + Math.floor(Math.random() * 180)));
        return details;
      } catch (err) {
        return { imdbId, title: imdbId, description: '', rating: null, releaseDate: null, duration: null, posterUrl: '', genres: [], _error: err.message };
      }
    },
    onProgress
  );

  // Keep only those with a title
  return movies.filter((m) => m && m.imdbId);
}
