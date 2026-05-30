import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { randomUUID } from 'crypto';
import type { Request } from 'express';

const UPLOAD_DIR = process.env.UPLOAD_DIR || path.join(process.cwd(), 'uploads');
const MAX_SIZE_MB = parseInt(process.env.UPLOAD_MAX_SIZE_MB || '50', 10);
const ALLOWED_MIMETYPES = [
  'model/gltf-binary',
  'model/gltf+json',
  'application/octet-stream',
];
const ALLOWED_EXTENSIONS = ['.glb', '.gltf'];

if (!fs.existsSync(UPLOAD_DIR)) {
  fs.mkdirSync(UPLOAD_DIR, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    cb(null, UPLOAD_DIR);
  },
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    const uniqueName = `${randomUUID()}${ext}`;
    cb(null, uniqueName);
  },
});

function fileFilter(
  _req: Request,
  file: Express.Multer.File,
  cb: multer.FileFilterCallback
): void {
  const ext = path.extname(file.originalname).toLowerCase();
  const isMimeOk = ALLOWED_MIMETYPES.includes(file.mimetype);
  const isExtOk = ALLOWED_EXTENSIONS.includes(ext);

  if (isMimeOk || isExtOk) {
    cb(null, true);
  } else {
    cb(new Error('Only .glb and .gltf files are allowed'));
  }
}

export const uploadMiddleware = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: MAX_SIZE_MB * 1024 * 1024,
  },
});

export { UPLOAD_DIR };
