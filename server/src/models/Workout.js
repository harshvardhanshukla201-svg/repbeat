import mongoose from 'mongoose';

export const BLOCK_TYPES = ['warmup', 'heavy', 'light', 'cooldown'];

const blockSchema = new mongoose.Schema(
  {
    label: {
      type: String,
      required: [true, 'Every block needs a name'],
      trim: true,
      maxlength: [60, 'Block names must be 60 characters or fewer'],
    },
    type: {
      type: String,
      required: [true, 'Every block needs a type'],
      enum: { values: BLOCK_TYPES, message: 'Choose a block type from the list' },
    },
    minutes: {
      type: Number,
      required: [true, 'Every block needs a length'],
      min: [1, 'A block must be at least 1 minute long'],
      max: [120, 'A block must be 120 minutes or shorter'],
    },
    // Sets and reps, such as "4 × 5". Blocks from a weekly split have one.
    detail: { type: String, trim: true, maxlength: [40, 'Sets and reps must be 40 characters or fewer'] },
  },
  { _id: false },
);

// Blocks are embedded: they only make sense as part of their workout, so they
// are always stored and loaded with it.
const workoutSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Workout name is required'],
      trim: true,
      maxlength: [80, 'Workout name must be 80 characters or fewer'],
    },
    blocks: {
      type: [blockSchema],
      validate: {
        validator: (blocks) => blocks.length >= 1 && blocks.length <= 12,
        message: 'A workout needs between 1 and 12 blocks',
      },
    },
    // Songs chosen for this workout. They are links, so a song can be on many days.
    songs: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Song' }],
    // Only set on the days of a weekly split, such as day 4 of 'ppl'.
    splitId: String,
    day: { type: Number, min: 1, max: 7 },
  },
  { timestamps: true, versionKey: false },
);

export const Workout = mongoose.model('Workout', workoutSchema);
