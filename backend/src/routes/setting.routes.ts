import { Router } from 'express';
import { getSettings, updateSettings, exportBackup } from '../controllers/setting.controller';
import { authenticate, authorize } from '../middleware/auth';

const router = Router();

// GET /api/settings is public — returns store config (name, theme, maintenance, etc.)
router.get('/', getSettings);

// All other routes require admin auth
router.use(authenticate);
router.use(authorize('ADMIN'));

router.get('/backup', exportBackup);
router.put('/', updateSettings);

export default router;
