// Looks up song details with Apple's iTunes Search API, which needs no account
// or key. It allows about 20 searches a minute.
import { ApiError } from '../middleware/errors.js';

const SEARCH_URL = 'https://itunes.apple.com/search';
const STORE_COUNTRY = 'IN';
const TIMEOUT_MS = 8000;

/** @returns [{ id, title, artist, durationSec, artworkUrl }] */
export async function searchMusic(term) {
  const query = new URLSearchParams({
    term,
    media: 'music',
    entity: 'song',
    limit: '8',
    country: STORE_COUNTRY,
  });

  let data;
  try {
    const response = await fetch(`${SEARCH_URL}?${query}`, { signal: AbortSignal.timeout(TIMEOUT_MS) });
    if (!response.ok) throw new Error(`Apple responded with ${response.status}`);
    data = await response.json();
  } catch (err) {
    console.error('Song search failed:', err.message);
    // 502 means that a service we depend on failed.
    throw new ApiError(502, 'Song search is not available right now. You can still type the details yourself.');
  }

  // Keep only what RepBeat needs, within the limits of the Song model.
  return data.results
    .map((track) => ({
      id: track.trackId,
      title: track.trackName.slice(0, 120),
      artist: track.artistName.slice(0, 120),
      durationSec: Math.round(track.trackTimeMillis / 1000),
      // Apple links to a 100-pixel cover. The same address works for larger ones.
      artworkUrl: track.artworkUrl100?.replace('100x100', '600x600'),
    }))
    .filter((song) => song.durationSec >= 10 && song.durationSec <= 3600);
}
