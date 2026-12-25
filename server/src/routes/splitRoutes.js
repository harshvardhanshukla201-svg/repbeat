import { Router } from 'express';
import { addSplit, listSplits, removeSplit } from '../controllers/splitController.js';

const router = Router();

router.get('/', listSplits);
router.route('/:splitId/workouts').post(addSplit).delete(removeSplit);

export default router;
