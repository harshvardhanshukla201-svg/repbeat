import { Workout } from '../models/Workout.js';
import { ApiError } from '../middleware/errors.js';
import { splits } from '../data/splits.js';

function findSplit(id) {
  const split = splits.find((item) => item.id === id);
  if (!split) throw new ApiError(404, 'Split not found');
  return split;
}

/** Saves the training days of a split as workouts. Days already saved stay as they are. */
export async function saveSplit(split) {
  const saved = await Workout.find({ splitId: split.id });
  const missing = split.days.filter(({ day }) => !saved.some((workout) => workout.day === day));
  await Workout.create(missing.map((day) => ({ ...day, splitId: split.id })));
  return Workout.find({ splitId: split.id }).sort({ day: 1 });
}

export function listSplits(req, res) {
  res.json(splits);
}

export async function addSplit(req, res) {
  res.status(201).json(await saveSplit(findSplit(req.params.splitId)));
}

export async function removeSplit(req, res) {
  await Workout.deleteMany({ splitId: findSplit(req.params.splitId).id });
  res.status(204).end();
}
