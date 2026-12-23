import 'dotenv/config';
import mongoose from 'mongoose';
import { createApp } from './app.js';

const { PORT = 5000, MONGODB_URI } = process.env;

if (!MONGODB_URI) {
  console.error('MONGODB_URI is not set. Copy server/.env.example to server/.env first.');
  process.exit(1);
}

try {
  await mongoose.connect(MONGODB_URI, { serverSelectionTimeoutMS: 8000 });
  createApp().listen(PORT, () => console.log(`API running at http://localhost:${PORT}`));
} catch (err) {
  console.error('Could not connect to MongoDB:', err.message);
  process.exit(1);
}
