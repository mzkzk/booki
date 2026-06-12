import { Router } from 'express';
import { getSettings, updateSettings, exportBackup } from '../controllers/setting.controller';
import { authenticate, authorize } from '../middleware/auth';

const router = Router();

router.use(authenticate);
router.use(authorize('ADMIN'));

router.get('/backup', exportBackup);
router.get('/', getSettings);
router.put('/', updateSettings);

export default router;
