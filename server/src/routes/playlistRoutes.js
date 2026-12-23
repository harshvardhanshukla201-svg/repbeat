import { Router } from 'express';
import { requireValidId } from '../middleware/errors.js';
import { deletePlaylist, getPlaylist, listPlaylists } from '../controllers/playlistController.js';

const router = Router();
router.param('id', requireValidId);

router.get('/', listPlaylists);
router.route('/:id').get(getPlaylist).delete(deletePlaylist);

export default router;
