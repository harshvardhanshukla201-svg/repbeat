import { useCallback, useEffect, useRef, useState } from 'react';
import { getAudio } from './audioStore.js';
import { connectAudio } from './sound.js';

/**
 * Plays a playlist from start to finish.
 * A song with an audio file is played. Without one, a timer runs for the length
 * of the song so the session still moves on.
 */
export function usePlayer(entries) {
  const [index, setIndex] = useState(0);
  const [elapsed, setElapsed] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [finished, setFinished] = useState(false);
  // null while we look for the file, then true or false.
  const [hasAudio, setHasAudio] = useState(null);
  const audioRef = useRef(null);

  const entry = entries[index];

  const goTo = useCallback((nextIndex) => {
    // If this is the song already loaded, start it again.
    if (audioRef.current) audioRef.current.currentTime = 0;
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

  // Load the audio file whenever the current song changes.
  useEffect(() => {
    const audio = new Audio();
    let url = null;
    let cancelled = false;
    audioRef.current = audio;
    setHasAudio(null);

    getAudio(entry.song)
      .catch(() => undefined) // storage can be blocked, for example in private windows
      .then((file) => {
        if (cancelled) return;
        if (file) {
          url = URL.createObjectURL(file);
          audio.src = url;
        }
        setHasAudio(Boolean(file));
      });

    return () => {
      cancelled = true;
      audio.pause();
      if (url) URL.revokeObjectURL(url);
    };
  }, [index, entry.song]);

  // Play or pause the audio file, and follow its position.
  useEffect(() => {
    const audio = audioRef.current;
    if (!hasAudio || !playing) return undefined;

    const onTime = () => setElapsed(audio.currentTime);
    const onError = () => setHasAudio(false); // fall back to the timer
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
  }, [hasAudio, playing, next]);

  // No audio file: count the time ourselves. Using the clock rather than
  // counting ticks stays correct when the browser slows down a hidden tab.
  useEffect(() => {
    if (hasAudio !== false || !playing) return undefined;
    let last = Date.now();
    const timer = setInterval(() => {
      const now = Date.now();
      const passed = (now - last) / 1000;
      last = now;
      setElapsed((current) => current + passed);
    }, 250);
    return () => clearInterval(timer);
  }, [hasAudio, playing]);

  useEffect(() => {
    if (hasAudio === false && elapsed >= entry.durationSec) next();
  }, [elapsed, entry.durationSec, hasAudio, next]);

  return { index, entry, elapsed, playing, finished, hasAudio, setPlaying, goTo, next };
}
