/** A split's saved days, in order. */
export const daysOf = (workouts, splitId) =>
  workouts.filter((workout) => workout.splitId === splitId).sort((a, b) => a.day - b.day);

/**
 * The workout to show first: usually the newest one. If that belongs to a weekly
 * split, it is the day after the last one you built a playlist for.
 * Workouts are listed oldest first, and playlists newest first.
 */
export function nextWorkout(workouts, playlists) {
  const newest = workouts.at(-1);
  if (!newest?.splitId) return newest;
  const days = daysOf(workouts, newest.splitId);
  const last = playlists.find((playlist) => days.some((day) => day._id === playlist.workout));
  const lastIndex = days.findIndex((day) => day._id === last?.workout); // -1 if there is none
  return days[(lastIndex + 1) % days.length];
}
