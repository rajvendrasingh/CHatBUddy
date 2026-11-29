import { Router } from 'express';
import { body } from 'express-validator';
import {
  getMessages,
  sendMessage,
  editMessage,
  deleteMessage,
  reactToMessage,
  starMessage,
  getStarredMessages,
  searchMessages,
  forwardMessage,
} from '../controllers/message.controller.js';
import { protect } from '../middleware/auth.js';
import validate from '../middleware/validate.js';
import multer from 'multer';
import { CloudinaryStorage } from 'multer-storage-cloudinary';
import cloudinary from '../config/cloudinary.js';

const router = Router();

// Mixed upload storage for messages
const messageStorage = new CloudinaryStorage({
  cloudinary,
  params: async (req, file) => ({
    folder: file.mimetype.startsWith('image/')
      ? 'chatbuddy/messages/images'
      : 'chatbuddy/messages/docs',
    resource_type: file.mimetype.startsWith('image/') ? 'image' : 'raw',
  }),
});

const upload = multer({
  storage: messageStorage,
  limits: { fileSize: 20 * 1024 * 1024, files: 5 },
});

router.use(protect);

router.get('/starred', getStarredMessages);
router.get('/search', searchMessages);
router.get('/:conversationId', getMessages);

router.post(
  '/',
  upload.array('attachments', 5),
  [body('conversationId').isMongoId().withMessage('Invalid conversation ID')],
  validate,
  sendMessage
);

router.patch(
  '/:id',
  [body('content').trim().isLength({ min: 1 }).withMessage('Content is required')],
  validate,
  editMessage
);

router.delete('/:id', deleteMessage);
router.post('/:id/react', [body('emoji').notEmpty()], validate, reactToMessage);
router.post('/:id/star', starMessage);
router.post('/:id/forward', [body('targetConversationIds').isArray({ min: 1 })], validate, forwardMessage);

export default router;
