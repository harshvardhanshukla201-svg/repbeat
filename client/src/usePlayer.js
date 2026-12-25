import { useCallback, useEffect, useRef, useState } from 'react';
import { getAudio } from './audioStore.js';
import { connectAudio } from './sound.js';
import { getPlayback, pauseTrack, playTrack, resumeTrack } from './spotify.js';

/**
 * Plays a playlist from start to finish. Each song has one source:
 * - 'spotify': the full song, if findTrack is given and finds it
 * - 'file': an audio file saved in this browser
 * - 'none': a timer runs for the length of the song, so the session moves on
 */
export function usePlayer(entries, findTrack) {
  const [index, setIndex] = useState(0);
  const [elapsed, setElapsed] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [finished, setFinished] = useState(false);
  const [problem, setProblem] = useState('');
  const [restarts, setRestarts] = useState(0);
  const [loaded, setLoaded] = useState({}); // { index, source, uri }
  const audioRef = useRef(null);
  const startedRef = useRef(null);

  const entry = entries[index];
  // null while the current song is still being looked up.
  const source = loaded.index === index ? loaded.source : null;

  const goTo = useCallback((nextIndex) => {
    // If this is the song already loaded, start it again.
    if (audioRef.current) audioRef.current.currentTime = 0;
    setRestarts((count) => count + 1);
    setIndex(nextIndex);
    setElapsed(0);
    setFinished(false);
  }, []);

  const next = useCallback(() => {
    if (index + 1 < entries.length) {
      goTo(index + 1);
    } else {
      setPlaying(false);
      setFinished(true);
    }
  }, [entries.length, goTo, index]);

  // Find where the current song can be played from.
  useEffect(() => {
    const audio = new Audio();
    let url = null;
    let cancelled = false;
    audioRef.current = audio;
    setProblem('');

    async function load() {
      if (findTrack) {
        try {
          const uri = await findTrack(entry);
          if (uri) return { index, source: 'spotify', uri };
        } catch (err) {
          if (!cancelled) setProblem(err.message);
        }
      }
      // Storage can be blocked, for example in private windows.
      const file = await getAudio(entry.song).catch(() => undefined);
      if (!file || cancelled) return { index, source: 'none' };
      url = URL.createObjectURL(file);
      audio.src = url;
      return { index, source: 'file' };
    }
    load().then((result) => {
      if (!cancelled) setLoaded(result);
    });

    return () => {
      cancelled = true;
      audio.pause();
      if (url) URL.revokeObjectURL(url);
    };
    // Only the song matters here: entries is a new list after every refresh.
  }, [index, entry.song, findTrack]);

  // Play or pause the audio file, and follow its position.
  useEffect(() => {
    const audio = audioRef.current;
    if (source !== 'file' || !playing) return undefined;

    const onTime = () => setElapsed(audio.currentTime);
    const onError = () => setLoaded({ index, source: 'none' }); // fall back to the timer
    audio.addEventListener('timeupdate', onTime);
    audio.addEventListener('ended', next);
    audio.addEventListener('error', onError);
    connectAudio(audio);
    audio.play().catch((err) => {
      if (err.name === 'NotAllowedError') setPlaying(false); // the browser wants a click first
    });

    return () => {
      audio.removeEventListener('timeupdate', onTime);
      audio.removeEventListener('ended', next);
      audio.removeEventListener('error', onError);
      audio.pause();
    };
  }, [source, playing, next, index]);

  // Play or pause the Spotify track, and ask twice a second where it is.
  useEffect(() => {
    if (source !== 'spotify' || !playing) return undefined;
    const thisStart = `${index}-${restarts}`;
    let stopped = false;
    let timer;
    let heard = null; // the track, once it is really playing
    let checks = 0;

    async function follow() {
      const state = await getPlayback().catch(() => null);
      if (stopped) return;
      checks += 1;
      const track = state?.track_window.current_track.uri;
      if (state && !state.paused && (!heard || heard === track)) {
        heard = track;
        setElapsed(state.position / 1000);
      } else if (heard && state && (state.position === 0 || heard !== track)) {
        next(); // Spotify goes back to 0 and pauses when a song ends
      } else if (heard) {
        setPlaying(false); // paused, or moved to another device, in a Spotify app
      } else if (checks > 20) {
        setProblem('Spotify did not start playing. Press Play to try again.');
        startedRef.current = null;
        setPlaying(false);
      }
    }

    async function start() {
      try {
        if (startedRef.current === thisStart) await resumeTrack();
        else await playTrack(loaded.uri);
        if (stopped) return;
        startedRef.current = thisStart;
        timer = setInterval(follow, 500);
      } catch (err) {
        if (stopped) return;
        setProblem(err.message);
        setLoaded({ index, source: 'none' });
      }
    }
    start();

    return () => {
      stopped = true;
      clearInterval(timer);
      pauseTrack();
    };
  }, [source, loaded.uri, playing, next, index, restarts]);

  // Nothing to play: count the time ourselves. Using the clock rather than
  // counting ticks stays correct when the browser slows down a hidden tab.
  useEffect(() => {
    if (source !== 'none' || !playing) return undefined;
    let last = Date.now();
    const timer = setInterval(() => {
      const now = Date.now();
      const passed = (now - last) / 1000;
      last = now;
      setElapsed((current) => current + passed);
    }, 250);
    return () => clearInterval(timer);
  }, [source, playing]);

  useEffect(() => {
    if (source === 'none' && elapsed >= entry.durationSec) next();
  }, [elapsed, entry.durationSec, source, next]);

  return { index, entry, elapsed, playing, finished, source, uri: loaded.uri, problem, setPlaying, goTo, next };
}
