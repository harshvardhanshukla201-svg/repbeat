import { Workout } from '../models/Workout.js';
import { findOrFail, pick } from '../helpers.js';

const FIELDS = ['name', 'blocks', 'songs'];

export async function listWorkouts(req, res) {
  res.json(await Workout.find().sort({ createdAt: 1, day: 1 }));
}

export async function createWorkout(req, res) {
  res.status(201).json(await Workout.create(pick(req.body, FIELDS)));
}

export async function updateWorkout(req, res) {
  const workout = await findOrFail(Workout, req.params.id);
  workout.set(pick(req.body, FIELDS));
  res.json(await workout.save());
}

export async function deleteWorkout(req, res) {
  const workout = await findOrFail(Workout, req.params.id);
  await workout.deleteOne();
  res.status(204).end();
}

export async function copyWorkout(req, res) {
  const workout = await findOrFail(Workout, req.params.id);
  const { name, blocks, songs } = workout.toObject();
  res.status(201).json(await Workout.create({
    name: `${name} (copy)`,
    blocks,
    songs,
  }));
}
