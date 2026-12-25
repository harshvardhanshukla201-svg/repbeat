// Everything to do with Spotify, which is optional. The browser talks to Spotify
// directly, so RepBeat's own server never sees the user's login.
import { useSyncExternalStore } from 'react';
import { pickMatch } from './songMatch.js';

const CLIENT_ID = import.meta.env.VITE_SPOTIFY_CLIENT_ID;
const SCOPES = 'streaming user-read-email user-read-private user-read-playback-state user-modify-playback-state';
const STORAGE_KEY = 'repbeat-spotify';

export const spotifyAvailable = Boolean(CLIENT_ID);

// --- The saved login -------------------------------------------------------

const listeners = new Set();
const readLogin = () => JSON.parse(localStorage.getItem(STORAGE_KEY));
export const isConnected = () => spotifyAvailable && localStorage.getItem(STORAGE_KEY) !== null;

function subscribe(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** True while the user is logged in to Spotify. Components update by themselves. */
export const useSpotifyConnected = () => useSyncExternalStore(subscribe, isConnected);

function saveLogin(login) {
  if (login) localStorage.setItem(STORAGE_KEY, JSON.stringify(login));
  else localStorage.removeItem(STORAGE_KEY);
  listeners.forEach((listener) => listener());
}

// --- Logging in (OAuth with PKCE) ------------------------------------------

const toBase64Url = (bytes) =>
  btoa(String.fromCharCode(...bytes)).replaceAll('+', '-').replaceAll('/', '_').replaceAll('=', '');
const randomText = () => toBase64Url(crypto.getRandomValues(new Uint8Array(48)));
const redirectUri = () => `${window.location.origin}/`;

/** Sends the user to Spotify's own login page. RepBeat never sees the password. */
export async function connectSpotify() {
  // Spotify does not accept "localhost", so move to the same app at 127.0.0.1.
  if (window.location.hostname === 'localhost') {
    window.location.href = `http://127.0.0.1:${window.location.port}/?spotify=connect`;
    return;
  }
  // Spotify gets a scrambled copy (hash) of a secret now, and the secret itself
  // later. Only the browser that started the login can therefore finish it.
  const verifier = randomText();
  const state = randomText();
  sessionStorage.setItem('spotify-login', JSON.stringify({ verifier, state }));
  const hash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier));

  window.location.href = `https://accounts.spotify.com/authorize?${new URLSearchParams({
    client_id: CLIENT_ID,
    response_type: 'code',
    redirect_uri: redirectUri(),
    scope: SCOPES,
    state,
    code_challenge_method: 'S256',
    code_challenge: toBase64Url(new Uint8Array(hash)),
  })}`;
}

async function requestToken(details) {
  const response = await fetch('https://accounts.spotify.com/api/token', {
    method: 'POST',
    body: new URLSearchParams({ client_id: CLIENT_ID, ...details }),
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw Object.assign(new Error('Spotify did not accept the login. Connect again.'), { status: response.status });
  }
  saveLogin({
    accessToken: data.access_token,
    refreshToken: data.refresh_token ?? readLogin()?.refreshToken,
    expiresAt: Date.now() + data.expires_in * 1000,
  });
}

/** Runs once when the page loads, in case Spotify has just sent the user back. */
async function finishLogin() {
  const params = new URLSearchParams(window.location.search);
  if (!spotifyAvailable || !['spotify', 'code', 'error'].some((name) => params.has(name))) return;
  window.history.replaceState(null, '', `/${window.location.hash}`); // tidy the address
  if (params.has('spotify')) {
    await connectSpotify();
    await new Promise(() => {}); // the page is about to leave, so wait here
  }
  const saved = JSON.parse(sessionStorage.getItem('spotify-login'));
  sessionStorage.removeItem('spotify-login');
  if (params.has('error')) throw new Error('Spotify was not connected.');
  if (!saved || params.get('state') !== saved.state) throw new Error('That Spotify login could not be checked. Try again.');
  await requestToken({
    grant_type: 'authorization_code',
    code: params.get('code'),
    redirect_uri: redirectUri(),
    code_verifier: saved.verifier,
  });
}
export const loginFinished = finishLogin();
loginFinished.catch(() => {}); // SpotifyBar shows the message

let refreshing = null;

/** A key that works now. They last an hour, so this swaps old ones for new. */
async function getToken() {
  const login = readLogin();
  if (!login) throw new Error('Spotify is not connected.');
  if (login.expiresAt - Date.now() > 60_000) return login.accessToken;

  refreshing ??= requestToken({ grant_type: 'refresh_token', refresh_token: login.refreshToken })
    .catch((err) => {
      if (err.status === 400) disconnectSpotify(); // the login was cancelled at Spotify
      throw err;
    })
    .finally(() => {
      refreshing = null;
    });
  await refreshing;
  return readLogin().accessToken;
}

// --- Searching -------------------------------------------------------------

const PROBLEMS = {
  401: 'Your Spotify login has ended. Disconnect, then connect again.',
  403: 'Spotify refused. The account needs Premium and must be added to this app in the Spotify dashboard.',
  429: 'Spotify is getting too many requests. Wait a little, then try again.',
};

async function callSpotify(path, { method = 'GET', body } = {}) {
  const token = await getToken();
  const response = await fetch(`https://api.spotify.com/v1${path}`, {
    method,
    headers: { Authorization: `Bearer ${token}`, ...(body && { 'Content-Type': 'application/json' }) },
    body: body && JSON.stringify(body),
  });
  if (!response.ok) {
    const message = PROBLEMS[response.status] ?? 'Spotify is not responding properly. Try again shortly.';
    throw Object.assign(new Error(message), { status: response.status });
  }
  return response.json().catch(() => null); // playback commands send nothing back
}

/** Same shape as the free search, plus the Spotify track. */
export async function searchSpotify(term) {
  const { tracks } = await callSpotify(`/search?${new URLSearchParams({ q: term, type: 'track', limit: 10 })}`);
  return tracks.items.filter(Boolean).map((track) => ({
    id: track.id,
    title: track.name.slice(0, 120),
    artist: track.artists.map((artist) => artist.name).join(', ').slice(0, 120),
    durationSec: Math.round(track.duration_ms / 1000),
    spotifyUri: track.uri,
    artworkUrl: track.album?.images?.[0]?.url,
  }));
}

/** Finds the Spotify version of a saved song, or null if none is close enough. */
export async function findOnSpotify(song) {
  const results = await searchSpotify(`${song.title} ${song.artist}`.trim());
  return pickMatch(song, results)?.spotifyUri ?? null;
}

/** "spotify:track:abc" -> the song's page on Spotify */
export const spotifyLink = (uri) => `https://open.spotify.com/track/${uri.split(':')[2]}`;

// --- Playing ---------------------------------------------------------------

let playerReady = null; // a promise for { player, deviceId }
let currentPlayer = null;

function loadPlayerScript() {
  return new Promise((resolve, reject) => {
    if (window.Spotify) {
      resolve();
      return;
    }
    window.onSpotifyWebPlaybackSDKReady = resolve;
    const script = document.createElement('script');
    script.src = 'https://sdk.scdn.co/spotify-player.js';
    script.onerror = () => reject(new Error('The Spotify player could not be loaded. Check your connection.'));
    document.head.append(script);
  });
}

async function createPlayer() {
  await loadPlayerScript();
  const player = new window.Spotify.Player({
    name: 'RepBeat',
    volume: 0.8,
    getOAuthToken: (use) => getToken().then(use, () => {}),
  });
  currentPlayer = player;
  return new Promise((resolve, reject) => {
    const fail = (message) => () => reject(new Error(message));
    player.addListener('ready', ({ device_id: deviceId }) => resolve({ player, deviceId }));
    player.addListener('initialization_error', fail('This browser cannot play Spotify. Try Chrome or Edge.'));
    player.addListener('authentication_error', fail(PROBLEMS[401]));
    player.addListener('account_error', fail('Spotify needs a Premium account to play here.'));
    setTimeout(fail('The Spotify player took too long to start. Try again.'), 15_000);
    player.connect();
  });
}

function closePlayer() {
  currentPlayer?.disconnect();
  currentPlayer = null;
  playerReady = null;
}

/** Turns this browser tab into a Spotify speaker, once. */
export function preparePlayer() {
  playerReady ??= createPlayer().catch((err) => {
    closePlayer();
    throw err;
  });
  return playerReady;
}

export function disconnectSpotify() {
  closePlayer();
  saveLogin(null);
}

/** Browsers only allow sound after a click, so call this from one. */
export const allowSound = () => currentPlayer?.activateElement();

// Commands wait for the one before, so quick skips cannot arrive out of order.
let lastCommand = Promise.resolve();
function queue(command) {
  const result = lastCommand.then(command);
  lastCommand = result.catch(() => {});
  return result;
}

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

export const playTrack = (uri) => queue(async () => {
  const { deviceId } = await preparePlayer();
  for (let attempt = 1; ; attempt += 1) {
    try {
      return await callSpotify(`/me/player/play?device_id=${deviceId}`, {
        method: 'PUT',
        body: { uris: [uri], position_ms: 0 },
      });
    } catch (err) {
      // A new speaker can take a moment to appear on Spotify's side.
      if (err.status !== 404 || attempt === 4) throw err;
      await wait(1000);
    }
  }
});
export const resumeTrack = () => queue(async () => (await preparePlayer()).player.resume());
export const pauseTrack = () => queue(() => currentPlayer?.pause());

/** What is playing in this tab, or null if Spotify is playing somewhere else. */
export const getPlayback = async () => (await preparePlayer()).player.getCurrentState();
