import multer from 'multer';
import { CloudinaryStorage } from 'multer-storage-cloudinary';
import cloudinary from './cloudinary.js';

const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/webp'];
const ALLOWED_DOC_TYPES = [
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.ms-excel',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'text/plain',
];

const avatarStorage = new CloudinaryStorage({
  cloudinary,
  params: {
    folder: 'chatbuddy/avatars',
    allowed_formats: ['jpg', 'jpeg', 'png', 'webp'],
    transformation: [{ width: 400, height: 400, crop: 'fill', gravity: 'face' }],
  },
});

const messageImageStorage = new CloudinaryStorage({
  cloudinary,
  params: {
    folder: 'chatbuddy/messages/images',
    allowed_formats: ['jpg', 'jpeg', 'png', 'gif', 'webp'],
  },
});

const messageDocStorage = new CloudinaryStorage({
  cloudinary,
  params: {
    folder: 'chatbuddy/messages/docs',
    resource_type: 'raw',
  },
});

const fileFilter = (allowedTypes) => (req, file, cb) => {
  if (allowedTypes.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new Error(`File type ${file.mimetype} not allowed`), false);
  }
};

export const uploadAvatar = multer({
  storage: avatarStorage,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB
  fileFilter: fileFilter(ALLOWED_IMAGE_TYPES),
});

export const uploadMessageImage = multer({
  storage: messageImageStorage,
  limits: { fileSize: 16 * 1024 * 1024 }, // 16MB
  fileFilter: fileFilter(ALLOWED_IMAGE_TYPES),
});

export const uploadMessageDoc = multer({
  storage: messageDocStorage,
  limits: { fileSize: 20 * 1024 * 1024 }, // 20MB
  fileFilter: fileFilter(ALLOWED_DOC_TYPES),
});
