import { Router } from 'express';
import { requireValidId } from '../middleware/errors.js';
import { searchSongs } from '../controllers/searchController.js';
import { createSong, deleteSong, listSongs, updateSong } from '../controllers/songController.js';

const router = Router();
router.param('id', requireValidId);

router.get('/search', searchSongs);
router.route('/').get(listSongs).post(createSong);
router.route('/:id').patch(updateSong).delete(deleteSong);

export default router;
