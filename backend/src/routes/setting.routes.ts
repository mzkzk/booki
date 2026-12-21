import { Router } from 'express';
import { getSettings, updateSettings, exportBackup } from '../controllers/setting.controller';
import { authenticate, authorize, requirePermission } from '../middleware/auth';

const router = Router();

// GET /api/settings is public — returns store config (name, theme, maintenance, etc.)
router.get('/', getSettings);

router.use(authenticate);

router.put('/', requirePermission('manage_settings'), updateSettings);
router.get('/backup', authorize('ADMIN'), exportBackup);

export default router;
