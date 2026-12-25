// Drops brackets, " - Remastered" endings, spaces and punctuation.
const simplify = (title) =>
  title.toLowerCase().replace(/\(.*?\)|\[.*?\]| - .*$/g, '').replace(/[^\p{L}\p{N}]/gu, '');

const MAX_DIFFERENCE_SEC = 15;

/**
 * Picks the search result that is most likely the same recording: the title
 * must match and the length must be close. Remixes often share a title, but
 * rarely a length. Returns null rather than guess.
 */
export function pickMatch(song, results) {
  const wanted = simplify(song.title);
  const difference = (result) => Math.abs(result.durationSec - song.durationSec);

  const matches = results.filter((result) => {
    const found = simplify(result.title);
    if (!wanted || !found) return false;
    return (found.includes(wanted) || wanted.includes(found)) && difference(result) <= MAX_DIFFERENCE_SEC;
  });
  return matches.sort((a, b) => difference(a) - difference(b))[0] ?? null;
}
