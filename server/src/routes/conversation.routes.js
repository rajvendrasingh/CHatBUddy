import { Router } from 'express';
import { body } from 'express-validator';
import {
  getOrCreatePrivateConversation,
  getConversations,
  getConversation,
  createGroup,
  updateGroup,
  addGroupMembers,
  removeGroupMember,
  toggleGroupAdmin,
  toggleArchive,
} from '../controllers/conversation.controller.js';
import { protect } from '../middleware/auth.js';
import { uploadAvatar } from '../config/multer.js';
import validate from '../middleware/validate.js';

const router = Router();

router.use(protect);

router.get('/', getConversations);
router.post('/', [body('userId').isMongoId().withMessage('Invalid user ID')], validate, getOrCreatePrivateConversation);
router.get('/:id', getConversation);
router.patch('/:id/archive', toggleArchive);

router.post(
  '/group',
  uploadAvatar.single('groupAvatar'),
  [
    body('groupName').trim().isLength({ min: 1, max: 100 }).withMessage('Group name is required'),
    body('members').isArray({ min: 1 }).withMessage('At least one member is required'),
  ],
  validate,
  createGroup
);

router.patch('/group/:id', uploadAvatar.single('groupAvatar'), updateGroup);
router.post('/group/:id/members', [body('members').isArray({ min: 1 })], validate, addGroupMembers);
router.delete('/group/:id/members/:userId', removeGroupMember);
router.patch('/group/:id/admins/:userId', toggleGroupAdmin);

export default router;
