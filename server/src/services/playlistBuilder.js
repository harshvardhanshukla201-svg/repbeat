// Turns a workout and a song library into an ordered playlist.
// This file knows nothing about Express or MongoDB, so it is easy to test.

export const ENERGY_RANGE = {
  warmup: [1, 2],
  light: [2, 3],
  heavy: [4, 5],
  cooldown: [1, 2],
};

/** How far an energy level is outside a range. 0 means it is inside. */
const distanceFromRange = (energy, [low, high]) => Math.max(low - energy, energy - high, 0);

/** The songs that may play in a block. */
export function findCandidates(songs, blockType) {
  // New songs never play during heavy sets.
  const allowed = blockType === 'heavy' ? songs.filter((song) => song.proven) : songs;
  if (allowed.length === 0) return [];

  // Usually the smallest distance is 0. If no song fits, use the closest ones.
  const range = ENERGY_RANGE[blockType];
  const smallest = Math.min(...allowed.map((song) => distanceFromRange(song.energy, range)));
  return allowed.filter((song) => distanceFromRange(song.energy, range) === smallest);
}

/** Chooses the next song: least played first, then your picks, then best fit or random. */
function pickSong(candidates, { playCounts, lastSong, remainingSec, random, picks }) {
  // Never play the same song twice in a row unless it is the only choice.
  const notLast = candidates.filter((song) => song !== lastSong);
  const pool = notLast.length > 0 ? notLast : candidates;

  const plays = (song) => playCounts.get(song) ?? 0;
  const fewestPlays = Math.min(...pool.map(plays));
  const equallyPlayed = pool.filter((song) => plays(song) === fewestPlays);

  // Songs picked for this workout go first. The rest of the library fills the gaps.
  const picked = equallyPlayed.filter((song) => picks.includes(song));
  const leastPlayed = picked.length > 0 ? picked : equallyPlayed;

  // Near the end of a block, pick the song that finishes closest to it.
  const longest = Math.max(...leastPlayed.map((song) => song.durationSec));
  if (remainingSec <= longest) {
    const miss = (song) => Math.abs(song.durationSec - remainingSec);
    return leastPlayed.reduce((best, song) => (miss(song) < miss(best) ? song : best));
  }
  return leastPlayed[Math.floor(random() * leastPlayed.length)];
}

function explainChoice(block, song, isRepeat, isPick) {
  const [low, high] = ENERGY_RANGE[block.type];
  const fits = distanceFromRange(song.energy, [low, high]) === 0;
  const start = isPick ? 'You picked this one. ' : '';
  const match = start + (fits
    ? `${block.label} needs energy ${low}–${high}, and this is a ${song.energy}.`
    : `${block.label} needs energy ${low}–${high}. This ${song.energy} is the closest you have.`);
  return isRepeat ? `${match} Repeated because you ran out of other songs that fit.` : match;
}

function describeProblems(block, candidates, repeatSec) {
  const [low, high] = ENERGY_RANGE[block.type];
  const wanted = `${block.type === 'heavy' ? 'proven ' : ''}songs with energy ${low}–${high}`;

  if (candidates.length === 0) return [`${block.label} has no music. Add ${wanted}.`];
  if (distanceFromRange(candidates[0].energy, [low, high]) > 0) {
    return [`${block.label} has no songs that match, so the closest were used. Add ${wanted}.`];
  }
  if (repeatSec > 0) {
    const minutes = Math.max(1, Math.round(repeatSec / 60));
    return [`${block.label} has about ${minutes} min of repeats. Add more ${wanted}.`];
  }
  return [];
}

/**
 * @param blocks  [{ label, type, minutes }] in workout order
 * @param songs   [{ title, durationSec, energy, proven, ... }]
 * @param options.picks   the songs from `songs` that were chosen for this workout
 * @param options.random  returns 0 to 1. Tests pass a fixed function.
 * @returns { entries, warnings }
 */
export function buildPlaylist(blocks, songs, { picks = [], random = Math.random } = {}) {
  const entries = [];
  const warnings = [];
  const playCounts = new Map();
  let clock = 0; // when the next song starts
  let blockEnd = 0; // when the current block is planned to end
  let lastSong = null;

  blocks.forEach((block, blockIndex) => {
    // Measured from the plan, not from the last song, so small overruns in one
    // block do not push every later block out of step.
    blockEnd += block.minutes * 60;
    const candidates = findCandidates(songs, block.type);
    let repeatSec = 0;

    if (candidates.length === 0) {
      clock = Math.max(clock, blockEnd);
    }

    let songsInBlock = 0;
    while (candidates.length > 0) {
      const remainingSec = blockEnd - clock;
      const song = pickSong(candidates, { playCounts, lastSong, remainingSec, random, picks });

      // Every block gets at least one song. After that, stop if another song
      // would miss the block's planned end by more than stopping now would.
      const overrunSec = song.durationSec - remainingSec;
      if (songsInBlock > 0 && overrunSec > remainingSec) break;

      const isRepeat = playCounts.has(song);
      if (isRepeat) repeatSec += song.durationSec;

      entries.push({
        song,
        blockIndex,
        startSec: clock,
        isRepeat,
        reason: explainChoice(block, song, isRepeat, picks.includes(song)),
      });
      songsInBlock += 1;
      playCounts.set(song, (playCounts.get(song) ?? 0) + 1);
      lastSong = song;
      clock += song.durationSec;
    }

    warnings.push(...describeProblems(block, candidates, repeatSec));
  });

  const unplayed = picks.filter((song) => !playCounts.has(song)).map((song) => song.title);
  if (unplayed.length > 0) {
    warnings.push(`Not played, because no block had room or the right energy: ${unplayed.join(', ')}.`);
  }
  return { entries, warnings };
}
