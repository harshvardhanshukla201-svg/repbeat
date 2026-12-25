import mongoose from 'mongoose';

const songSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Song title is required'],
      trim: true,
      maxlength: [120, 'Title must be 120 characters or fewer'],
    },
    artist: {
      type: String,
      trim: true,
      maxlength: [120, 'Artist must be 120 characters or fewer'],
      default: '',
    },
    durationSec: {
      type: Number,
      required: [true, 'Song length is required'],
      min: [10, 'A song must be at least 10 seconds long'],
      max: [3600, 'A song must be 60 minutes or shorter'],
    },
    energy: {
      type: Number,
      required: [true, 'Energy is required'],
      min: [1, 'Energy must be from 1 to 5'],
      max: [5, 'Energy must be from 1 to 5'],
      validate: { validator: Number.isInteger, message: 'Energy must be a whole number' },
    },
    // A proven song is one the user already knows and likes.
    // Only proven songs may play in heavy blocks.
    proven: { type: Boolean, default: false },
    // The same song on Spotify. Empty unless the user connects Spotify.
    spotifyUri: {
      type: String,
      default: '',
      match: [/^(spotify:track:[A-Za-z0-9]{22})?$/, 'That is not a Spotify track'],
    },
    // A link to the album cover. The picture itself stays with Apple or Spotify.
    artworkUrl: {
      type: String,
      default: '',
      maxlength: 500,
      match: [/^(https:\/\/\S+)?$/, 'That is not a picture link'],
    },
  },
  { timestamps: true, versionKey: false },
);

export const Song = mongoose.model('Song', songSchema);
