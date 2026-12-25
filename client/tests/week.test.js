import assert from 'node:assert/strict';
import { test } from 'node:test';
import { nextWorkout } from '../src/week.js';

const day = (number) => ({ _id: `day${number}`, splitId: 'bro', day: number });
const week = [{ _id: 'own' }, day(1), day(2), day(4)];

test('starts a split on its first day', () => {
  assert.equal(nextWorkout(week, [])._id, 'day1');
  assert.equal(nextWorkout(week, [{ workout: 'own' }])._id, 'day1');
});

test('moves to the next training day, and back to the start after the last', () => {
  assert.equal(nextWorkout(week, [{ workout: 'day2' }, { workout: 'day1' }])._id, 'day4');
  assert.equal(nextWorkout(week, [{ workout: 'day4' }])._id, 'day1');
});

test('without a split, shows the newest workout', () => {
  assert.equal(nextWorkout([{ _id: 'a' }, { _id: 'b' }], [])._id, 'b');
  assert.equal(nextWorkout([], []), undefined);
});
