import { ApiError } from '../middleware/errors.js';
import { searchMusic } from '../services/musicSearch.js';

export async function searchSongs(req, res) {
  const term = String(req.query.term ?? '').trim();
  if (term.length < 2 || term.length > 100) {
    throw new ApiError(400, 'Search for something between 2 and 100 characters long');
  }
  res.json(await searchMusic(term));
}
