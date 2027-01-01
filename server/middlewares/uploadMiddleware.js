import multer from 'multer';
import path from 'path';
import fs from 'fs';
import crypto from 'crypto';
import sharp from 'sharp';

// Upload configuration
export const UPLOAD_CONFIG = {
    KB_IMAGES: {
        destination: './uploads/kb/images',
        maxFileSize: 5 * 1024 * 1024, // 5MB
        allowedMimeTypes: ['image/jpeg', 'image/png', 'image/gif', 'image/webp'],
        allowedExtensions: ['.jpg', '.jpeg', '.png', '.gif', '.webp']
    }
};

// Ensure upload directory exists
const ensureUploadDir = (dir) => {
    if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
    }
};

// Multer storage configuration
const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        const uploadPath = UPLOAD_CONFIG.KB_IMAGES.destination;
        ensureUploadDir(uploadPath);
        cb(null, uploadPath);
    },
    filename: (req, file, cb) => {
        // Generate unique filename
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
        const ext = path.extname(file.originalname).toLowerCase();
        const filename = `kb-${uniqueSuffix}${ext}`;
        cb(null, filename);
    }
});

// File filter for validation
const fileFilter = (req, file, cb) => {
    const allowedTypes = UPLOAD_CONFIG.KB_IMAGES.allowedMimeTypes;
    const ext = path.extname(file.originalname).toLowerCase();
    const allowedExts = UPLOAD_CONFIG.KB_IMAGES.allowedExtensions;

    if (allowedTypes.includes(file.mimetype) && allowedExts.includes(ext)) {
        cb(null, true);
    } else {
        cb(new Error(`Invalid file type. Only ${allowedExts.join(', ')} files are allowed.`), false);
    }
};

// Multer upload middleware for KB
export const uploadKBImage = multer({
    storage,
    fileFilter,
    limits: {
        fileSize: UPLOAD_CONFIG.KB_IMAGES.maxFileSize
    }
});

// Multer storage for Goal attachments
const goalStorage = multer.diskStorage({
    destination: (req, file, cb) => {
        const uploadPath = './uploads/goals/attachments';
        ensureUploadDir(uploadPath);
        cb(null, uploadPath);
    },
    filename: (req, file, cb) => {
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
        const ext = path.extname(file.originalname).toLowerCase();
        const filename = `goal-${uniqueSuffix}${ext}`;
        cb(null, filename);
    }
});

export const uploadGoalAttachmentMiddleware = multer({
    storage: goalStorage,
    limits: { fileSize: 25 * 1024 * 1024 } // 25MB max
});

// Multer storage for Task attachments
const taskStorage = multer.diskStorage({
    destination: (req, file, cb) => {
        const uploadPath = './uploads/tasks/attachments';
        ensureUploadDir(uploadPath);
        cb(null, uploadPath);
    },
    filename: (req, file, cb) => {
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
        const ext = path.extname(file.originalname).toLowerCase();
        const filename = `task-${uniqueSuffix}${ext}`;
        cb(null, filename);
    }
});

export const uploadTaskAttachmentMiddleware = multer({
    storage: taskStorage,
    limits: { fileSize: 25 * 1024 * 1024 } // 25MB max
});

const AVATAR_UPLOAD_DIR = path.resolve('uploads', 'avatars');
const AVATAR_MAX_BYTES = 5 * 1024 * 1024; // 5MB
const AVATAR_ALLOWED_MIME = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
const AVATAR_ALLOWED_EXT = ['.jpg', '.jpeg', '.png', '.webp', '.gif'];

export const uploadUserAvatar = multer({
    storage: multer.memoryStorage(),
    limits: {
        fileSize: AVATAR_MAX_BYTES,
        files: 1
    },
    fileFilter: (req, file, cb) => {
        const ext = path.extname(file.originalname || '').toLowerCase();
        if (AVATAR_ALLOWED_MIME.includes(file.mimetype) && AVATAR_ALLOWED_EXT.includes(ext)) {
            cb(null, true);
        } else {
            cb(new Error('Invalid image format. Only JPG, PNG, WEBP, and GIF are allowed.'), false);
        }
    }
});

/**
 * Validate, strip EXIF metadata, resize (512x512), and compress user avatar to WebP.
 * @param {Buffer} buffer
 * @returns {Promise<string>} Public API path to the saved avatar
 */
export async function processAndSaveAvatar(buffer) {
    ensureUploadDir(AVATAR_UPLOAD_DIR);

    const metadata = await sharp(buffer, { failOn: 'error' }).metadata();
    if (!metadata || !['jpeg', 'png', 'webp', 'gif'].includes(metadata.format)) {
        throw new Error('Unsupported or corrupted image file.');
    }

    const filename = `avatar-${crypto.randomBytes(16).toString('hex')}.webp`;
    const outputPath = path.join(AVATAR_UPLOAD_DIR, filename);

    await sharp(buffer)
        .rotate() // Auto-orient and strip EXIF/GPS metadata
        .resize(512, 512, { fit: 'cover', position: 'centre' })
        .webp({ quality: 82 })
        .toFile(outputPath);

    return `/api/uploads/avatars/${filename}`;
}

/**
 * Safely delete an existing local user avatar file (prevents path traversal).
 * @param {string|null} avatarUrl
 */
export function deleteAvatarFile(avatarUrl) {
    try {
        if (!avatarUrl || typeof avatarUrl !== 'string') return false;
        const filename = path.basename(avatarUrl);
        if (!filename || !/^avatar-[a-f0-9]{32}\.webp$/i.test(filename)) return false;
        const resolved = path.resolve(AVATAR_UPLOAD_DIR, filename);
        if (!resolved.startsWith(AVATAR_UPLOAD_DIR + path.sep)) return false;
        if (fs.existsSync(resolved)) {
            fs.unlinkSync(resolved);
            return true;
        }
        return false;
    } catch (error) {
        console.error('Error deleting avatar file:', error);
        return false;
    }
}


/**
 * Get image dimensions using sharp
 * @param {string} filePath - Path to image file
 * @returns {Promise<{width: number, height: number}>}
 */
export async function getImageDimensions(filePath) {
    try {
        const metadata = await sharp(filePath).metadata();
        return {
            width: metadata.width,
            height: metadata.height
        };
    } catch (error) {
        console.error('Error getting image dimensions:', error);
        return { width: null, height: null };
    }
}

/**
 * Delete uploaded file
 * @param {string} filePath - Path to file to delete
 */
export function deleteUploadedFile(filePath) {
    try {
        if (fs.existsSync(filePath)) {
            fs.unlinkSync(filePath);
            return true;
        }
        return false;
    } catch (error) {
        console.error('Error deleting file:', error);
        return false;
    }
}
