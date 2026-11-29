import { Router } from 'express';
import { body } from 'express-validator';
import {
  searchUsers,
  getUserById,
  updateProfile,
  updateAvatar,
  removeAvatar,
  updatePrivacySettings,
  updateNotificationSettings,
  changePassword,
  blockUser,
  unblockUser,
  getBlockedUsers,
} from '../controllers/user.controller.js';
import { protect } from '../middleware/auth.js';
import { uploadAvatar } from '../config/multer.js';
import validate from '../middleware/validate.js';

const router = Router();

router.use(protect);

router.get('/search', searchUsers);
router.get('/blocked', getBlockedUsers);
router.get('/:id', getUserById);

router.patch(
  '/profile',
  [
    body('displayName').optional().trim().isLength({ min: 2, max: 50 }).withMessage('Display name must be 2-50 characters'),
    body('about').optional().trim().isLength({ max: 139 }).withMessage('About must be less than 139 characters'),
    body('theme').optional().isIn(['dark', 'light', 'system']).withMessage('Invalid theme'),
  ],
  validate,
  updateProfile
);

router.patch('/avatar', uploadAvatar.single('avatar'), updateAvatar);
router.delete('/avatar', removeAvatar);
router.patch('/privacy', updatePrivacySettings);
router.patch('/notifications', updateNotificationSettings);

router.patch(
  '/change-password',
  [
    body('currentPassword').notEmpty().withMessage('Current password is required'),
    body('newPassword')
      .isLength({ min: 8 })
      .withMessage('New password must be at least 8 characters')
      .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/)
      .withMessage('Password must contain uppercase, lowercase and number'),
  ],
  validate,
  changePassword
);

router.post('/block/:userId', blockUser);
router.delete('/block/:userId', unblockUser);

export default router;
