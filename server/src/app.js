import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import express from 'express';
import songRoutes from './routes/songRoutes.js';
import splitRoutes from './routes/splitRoutes.js';
import workoutRoutes from './routes/workoutRoutes.js';
import playlistRoutes from './routes/playlistRoutes.js';
import { errorHandler, notFound } from './middleware/errors.js';

const clientBuild = fileURLToPath(new URL('../../client/dist', import.meta.url));

// Express 5 forwards rejected promises from async handlers to errorHandler,
// so the controllers do not need their own try/catch blocks.
export function createApp() {
  const app = express();
  app.use(express.json({ limit: '50kb' }));

  app.get('/api/health', (req, res) => res.json({ status: 'ok' }));
  app.use('/api/songs', songRoutes);
  app.use('/api/workouts', workoutRoutes);
  app.use('/api/playlists', playlistRoutes);
  app.use('/api/splits', splitRoutes);
  app.use('/api', notFound);

  // After `npm run build`, this server also serves the React app.
  if (existsSync(clientBuild)) app.use(express.static(clientBuild));

  app.use(notFound);
  app.use(errorHandler);
  return app;
}
