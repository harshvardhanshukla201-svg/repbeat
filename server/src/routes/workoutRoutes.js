import { Router } from 'express';
import { requireValidId } from '../middleware/errors.js';
import { createWorkout, copyWorkout, deleteWorkout, listWorkouts, updateWorkout } from '../controllers/workoutController.js';
import { createPlaylist } from '../controllers/playlistController.js';

const router = Router();
router.param('id', requireValidId);

router.route('/').get(listWorkouts).post(createWorkout);
router.route('/:id').patch(updateWorkout).delete(deleteWorkout);
router.post('/:id/copy', copyWorkout);
router.post('/:id/playlists', createPlaylist);

export default router;
