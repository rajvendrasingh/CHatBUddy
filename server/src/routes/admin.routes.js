import { Router } from 'express';
import {
  getDashboardStats,
  getUsers,
  toggleUserActive,
  deleteUser,
  updateUserRole,
  getConversations,
} from '../controllers/admin.controller.js';
import { protect, requireAdmin } from '../middleware/auth.js';

const router = Router();

router.use(protect, requireAdmin);

router.get('/stats', getDashboardStats);
router.get('/users', getUsers);
router.patch('/users/:id/toggle-active', toggleUserActive);
router.delete('/users/:id', deleteUser);
router.patch('/users/:id/role', updateUserRole);
router.get('/conversations', getConversations);

export default router;
