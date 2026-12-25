import mongoose from 'mongoose';

// A playlist is a record of one session. It keeps its own copy (a snapshot) of
// the workout and song details, so later edits and deletions do not change it.
const playlistSchema = new mongoose.Schema(
  {
    workout: { type: mongoose.Schema.Types.ObjectId, ref: 'Workout', required: true },
    workoutName: { type: String, required: true },
    blocks: [{ _id: false, label: String, type: { type: String }, minutes: Number, detail: String }],
    entries: [
      {
        _id: false,
        song: { type: mongoose.Schema.Types.ObjectId, ref: 'Song' },
        title: String,
        artist: String,
        durationSec: Number,
        energy: Number,
        proven: Boolean,
        blockIndex: Number,
        startSec: Number,
        isRepeat: Boolean,
        reason: String,
      },
    ],
    warnings: [String],
  },
  { timestamps: true, versionKey: false },
);

export const Playlist = mongoose.model('Playlist', playlistSchema);
