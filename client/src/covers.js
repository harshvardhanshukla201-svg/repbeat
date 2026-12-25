// Album covers. A song usually gets its cover when it is added from a search.
// For the rest, RepBeat looks once and saves what it finds.
import { useEffect, useState } from 'react';
import { searchSongs, songsApi } from './api.js';
import { pickMatch } from './songMatch.js';
import { spotifyLink } from './spotify.js';

/** Spotify shares the cover of any track publicly, so this needs no login. */
async function coverFromSpotify(uri) {
  const response = await fetch(`https://open.spotify.com/oembed?${new URLSearchParams({ url: spotifyLink(uri) })}`);
  return response.ok ? (await response.json()).thumbnail_url : '';
}

/** Apple's cover for the same title, artist and length. A wrong cover is worse than none. */
async function coverFromSearch(song) {
  const artist = song.artist.split(/[,&]/)[0].trim().toLowerCase();
  if (!artist) return '';
  const results = await searchSongs(`${song.title} ${song.artist}`.slice(0, 100));
  const sameArtist = results.filter((result) => result.artist.toLowerCase().includes(artist));
  return pickMatch(song, sameArtist)?.artworkUrl ?? '';
}

async function findCover(song) {
  const artworkUrl = await (song.spotifyUri ? coverFromSpotify(song.spotifyUri) : coverFromSearch(song));
  if (artworkUrl) await songsApi.update(song._id, { artworkUrl });
  return artworkUrl;
}

const lookups = new Map(); // song id -> promise, so each song is looked up once

/** The cover of a song, or '' while there is none. */
export function useCover(song) {
  const [found, setFound] = useState({}); // { id, url }

  useEffect(() => {
    if (!song || song.artworkUrl) return undefined;
    let cancelled = false;
    // A cover is only decoration, so a failed lookup shows nothing.
    if (!lookups.has(song._id)) lookups.set(song._id, findCover(song).catch(() => ''));
    lookups.get(song._id).then((url) => {
      if (!cancelled) setFound({ id: song._id, url });
    });
    return () => {
      cancelled = true;
    };
  }, [song]);

  return song?.artworkUrl || (found.id === song?._id && found.url) || '';
}
