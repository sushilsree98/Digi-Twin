import type { Request, Response, NextFunction } from 'express';
import multer from 'multer';

export function errorHandler(
  err: Error,
  _req: Request,
  res: Response,
  _next: NextFunction
): void {
  console.error('[Error]', err.message);

  if (err instanceof multer.MulterError) {
    if (err.code === 'LIMIT_FILE_SIZE') {
      res.status(413).json({ error: 'File too large', message: err.message });
      return;
    }
    res.status(400).json({ error: 'Upload error', message: err.message });
    return;
  }

  if (err.message.includes('Only .glb and .gltf')) {
    res.status(400).json({ error: 'Invalid file type', message: err.message });
    return;
  }

  res.status(500).json({ error: 'Internal server error', message: 'An unexpected error occurred' });
}
