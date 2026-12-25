// Runs the API without installing MongoDB. It downloads a MongoDB binary the
// first time, and keeps the data in server/.data between runs.
import { mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server-core';
import { createApp } from '../src/app.js';
import { Song } from '../src/models/Song.js';
import { Workout } from '../src/models/Workout.js';
import { saveSplit } from '../src/controllers/splitController.js';
import { splits } from '../src/data/splits.js';
import { sampleSongs } from './sampleData.js';

const PORT = 5000; // must match the proxy in client/vite.config.js
const dbPath = fileURLToPath(new URL('../.data', import.meta.url));
mkdirSync(dbPath, { recursive: true });

const mongo = await MongoMemoryServer.create({ instance: { dbPath, storageEngine: 'wiredTiger' } });
await mongoose.connect(mongo.getUri('repbeat'));

if ((await Song.countDocuments()) === 0 && (await Workout.countDocuments()) === 0) {
  await Song.create(sampleSongs);
  await saveSplit(splits[0]);
  console.log(`Added sample songs and the ${splits[0].name} split.`);
}

createApp().listen(PORT, () => console.log(`API running at http://localhost:${PORT}`));
