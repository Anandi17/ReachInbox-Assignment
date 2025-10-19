import express from 'express';
import { searchHandler, getHandler, markLabelsHandler, suggestReplyHandler } from '../controllers/email.controller';
const router = express.Router();

router.get('/search', searchHandler);
router.get('/:id', getHandler);
router.post('/:id/labels', markLabelsHandler);
router.post('/suggest', suggestReplyHandler);

export default router;
