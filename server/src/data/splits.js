// Weekly splits, taken from published training plans. Each one names its source.
// The sources give exercises, sets and reps. RepBeat works out the rest: which
// blocks are heavy, and about how long each takes.

const HEAVY_REPS = 8; // sets that can start at 8 reps or fewer count as heavy
const MINUTES_PER_SET = { heavy: 3, light: 2 }; // heavier sets need longer rests

/** 'Barbell bench press 4x6-8' -> a block */
function toBlock(line) {
  const [, label, sets, reps] = /^(.+) (\d+)x([\d-]+)$/.exec(line);
  const type = parseInt(reps, 10) <= HEAVY_REPS ? 'heavy' : 'light';
  return { label, type, minutes: sets * MINUTES_PER_SET[type], detail: `${sets} × ${reps.replace('-', '–')}` };
}

const makeDay = (day, name, ...exercises) => ({
  day, // 1 to 7. The days that are missing are rest days.
  name,
  blocks: [
    { label: 'Warm-up', type: 'warmup', minutes: 8 },
    ...exercises.map(toBlock),
    { label: 'Stretching', type: 'cooldown', minutes: 5 },
  ],
});

const chestAndBack = [
  'Barbell bench press 4x8', 'Pull-up 4x8', 'Incline dumbbell press 3x10',
  'Barbell row 3x10', 'Cable crossover 3x12', 'Seated cable row 3x12',
];
const shouldersAndArms = [
  'Military press 4x8', 'Dumbbell lateral raise 3x15', 'Face pull 3x15', 'Barbell curl 3x10',
  'Close-grip bench press 3x10', 'Incline dumbbell curl 3x12', 'Triceps pushdown 3x12',
];
const arnoldLegs = [
  'Barbell squat 4x8', 'Romanian deadlift 3x10', 'Leg press 3x12',
  'Lying leg curl 3x12', 'Calf raise 4x15', 'Hanging leg raise 3x15',
];

export const splits = [
  {
    id: 'ppl',
    name: 'Push Pull Legs',
    level: 'Intermediate',
    summary: 'Pushing muscles, pulling muscles, then legs. Twice a week: once heavy, once for volume.',
    source: { name: 'Jefit', url: 'https://www.jefit.com/blog/push-pull-legs-split' },
    days: [
      makeDay(1, 'Push A', 'Barbell bench press 4x5', 'Barbell shoulder press 3x8-10', 'Incline dumbbell press 3x10-12', 'Cable crossover 3x12-15', 'Dumbbell lateral raise 3x15', 'Triceps pushdown 3x12-15'),
      makeDay(2, 'Pull A', 'Barbell deadlift 3x5', 'Pull-up 3x8-10', 'Barbell row 3x8-10', 'Face pull 3x15', 'Barbell curl 3x10-12', 'Hammer curl 3x12-15'),
      makeDay(3, 'Legs A', 'Barbell squat 4x6', 'Romanian deadlift 3x8-10', 'Leg press 3x10-12', 'Lying leg curl 3x12-15', 'Standing calf raise 4x12-15', 'Hanging leg raise 3x12-15'),
      makeDay(4, 'Push B', 'Incline barbell press 4x6-8', 'Dumbbell bench press 3x10-12', 'Seated dumbbell press 3x10-12', 'Dumbbell lateral raise 3x15', 'Dip 3x10-12', 'Overhead triceps extension 3x12-15'),
      makeDay(5, 'Pull B', 'Barbell row 4x6-8', 'Wide-grip lat pulldown 3x10-12', 'Seated cable row 3x10-12', 'Dumbbell reverse fly 3x15', 'Incline dumbbell curl 3x10-12', 'Hammer curl 3x12-15'),
      makeDay(6, 'Legs B', 'Front squat 3x8-10', 'Barbell hip thrust 3x10-12', 'Bulgarian split squat 3x10-12', 'Seated leg curl 3x12-15', 'Leg extension 3x15', 'Seated calf raise 4x15'),
    ],
  },
  {
    id: 'bro',
    name: 'Bro Split',
    level: 'Intermediate to advanced',
    summary: 'One muscle group a day, with everything you have. Each gets a full week to recover.',
    // The source lists five days without saying where the rest days go.
    source: { name: 'BetterMe', url: 'https://betterme.world/articles/5-day-workout-routine-for-men/' },
    days: [
      makeDay(1, 'Chest', 'Barbell bench press 4x6-8', 'Incline dumbbell press 3x8-12', 'Dumbbell fly 3x10-15', 'Chest dip 3x12-15', 'Cable crossover 3x12-15'),
      makeDay(2, 'Back', 'Pull-up 4x8-12', 'Barbell row 4x6-8', 'T-bar row 3x8-12', 'Seated cable row 3x10-15', 'Dumbbell pullover 3x12-15'),
      makeDay(4, 'Legs', 'Barbell squat 4x6-8', 'Romanian deadlift 3x8-12', 'Leg press 3x10-15', 'Leg extension 3x12-15', 'Lying leg curl 3x12-15', 'Standing calf raise 4x15-20'),
      makeDay(5, 'Shoulders', 'Overhead press 4x6-8', 'Dumbbell lateral raise 4x10-15', 'Seated dumbbell press 3x8-12', 'Face pull 3x15-20', 'Dumbbell shrug 3x10-15'),
      makeDay(6, 'Arms', 'Barbell curl 3x8-12', 'Skull crusher 3x8-12', 'Hammer curl 3x10-15', 'Triceps pushdown 3x10-15', 'Preacher curl 3x12-15', 'Overhead triceps extension 3x12-15'),
    ],
  },
  {
    id: 'upper-lower',
    name: 'Upper Lower',
    level: 'Intermediate',
    summary: 'Upper body one day, lower body the next. Strength early in the week, muscle later.',
    source: { name: 'Jefit', url: 'https://www.jefit.com/blog/4-day-upper-lower-split' },
    days: [
      makeDay(1, 'Upper A', 'Barbell bench press 4x5', 'Barbell row 4x6', 'Barbell shoulder press 3x6-8', 'Pull-up 3x6-10', 'Dumbbell lateral raise 3x12-15', 'Barbell curl 2x8-10', 'Triceps pushdown 2x10-12'),
      makeDay(2, 'Lower A', 'Barbell squat 4x5', 'Romanian deadlift 3x8', 'Leg press 3x10', 'Seated leg curl 3x10-12', 'Standing calf raise 3x10-12', 'Kneeling cable crunch 3x12-15'),
      makeDay(4, 'Upper B', 'Incline dumbbell press 3x8-12', 'Seated cable row 3x10-12', 'Seated dumbbell press 3x10-12', 'Cable crossover 3x12-15', 'Face pull 3x15', 'Seated dumbbell curl 2x10-12', 'Dip 2x8-12'),
      makeDay(5, 'Lower B', 'Barbell deadlift 3x5', 'Bulgarian split squat 3x8-10', 'Barbell hip thrust 3x8-12', 'Leg extension 3x12-15', 'Lying leg curl 3x10-12', 'Seated calf raise 3x12-15'),
    ],
  },
  {
    id: 'arnold',
    name: 'Arnold Split',
    level: 'Intermediate to advanced',
    summary: 'Chest with back, shoulders with arms, then legs. All of it twice a week.',
    source: { name: 'Jefit', url: 'https://www.jefit.com/blog/arnold-split' },
    days: [
      makeDay(1, 'Chest and back', ...chestAndBack),
      makeDay(2, 'Shoulders and arms', ...shouldersAndArms),
      makeDay(3, 'Legs', ...arnoldLegs),
      makeDay(4, 'Chest and back', ...chestAndBack),
      makeDay(5, 'Shoulders and arms', ...shouldersAndArms),
      makeDay(6, 'Legs', ...arnoldLegs),
    ],
  },
  {
    id: 'full-body',
    name: 'Full Body',
    level: 'Good for beginners',
    summary: 'Every muscle, three times a week, with a rest day after each session.',
    source: { name: 'Jefit', url: 'https://www.jefit.com/blog/full-body-workout-plan' },
    days: [
      makeDay(1, 'Full body A', 'Barbell squat 4x6-8', 'Barbell bench press 4x6-8', 'Barbell row 3x8-10', 'Romanian deadlift 3x8-10', 'Dumbbell lateral raise 3x12-15', 'Triceps pushdown 2x10-12'),
      makeDay(3, 'Full body B', 'Pull-up 4x6-8', 'Military press 3x6-8', 'Leg press 3x10-12', 'Incline dumbbell press 3x8-12', 'Lying leg curl 4x10-12', 'Barbell curl 2x10-12'),
      makeDay(5, 'Full body C', 'Barbell deadlift 3x5', 'Dumbbell bench press 3x8-12', 'Seated cable row 3x10-12', 'Bulgarian split squat 3x8-10', 'Dumbbell lateral raise 2x12-15', 'Overhead triceps extension 2x10-12', 'Standing calf raise 3x10-12'),
    ],
  },
];
