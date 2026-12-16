import { Router } from 'express';
import multer from 'multer';
import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { config } from '../config.js';
import { HttpError, requireAuth, wrap } from '../middleware/common.js';
import { normalizeImage, sniffImage } from '../services/images.js';

export default function imageRoutes({ db }) {
  const r = Router();
  const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: config.maxImageBytes, files: config.maxImages } });

  r.post('/:id/images', requireAuth, (req, res, next) => {
    upload.array('images', config.maxImages)(req, res, (err) => {
      if (err?.code === 'LIMIT_FILE_SIZE') return next(new HttpError(413, `Each image must be under ${config.maxImageBytes / 1048576} MB`));
      if (err) return next(new HttpError(400, 'Upload failed'));
      next();
    });
  }, wrap(async (req, res) => {
    const post = db.prepare('SELECT id FROM posts WHERE id=? AND user_id=? AND expires_at>?').get(req.params.id, req.userId, Date.now());
    if (!post) throw new HttpError(404, 'Post not found');
    const files = req.files ?? [];
    if (!files.length) throw new HttpError(400, 'No images sent');
    const existing = db.prepare('SELECT COUNT(*) c FROM post_images WHERE post_id=?').get(post.id).c;
    if (existing + files.length > config.maxImages) throw new HttpError(400, `A wish can have at most ${config.maxImages} images`);

    const checked = [];
    for (const f of files) {
      if (!sniffImage(f.buffer)) throw new HttpError(400, 'Only JPEG, PNG or WebP images are allowed');
      try { checked.push({ buf: await normalizeImage(f.buffer), name: `${crypto.randomUUID()}.webp` }); }
      catch { throw new HttpError(400, 'That file is not a valid image'); }
    }
    await fs.mkdir(config.uploadDir, { recursive: true });
    for (const c of checked) await fs.writeFile(path.join(config.uploadDir, c.name), c.buf, { flag: 'wx' });
    const ins = db.prepare('INSERT INTO post_images(post_id,filename,created_at) VALUES(?,?,?)');
    db.transaction(() => checked.forEach((c) => ins.run(post.id, c.name, Date.now())))();
    res.status(201).json({ images: checked.map((c) => `/uploads/${c.name}`) });
  }));

  r.delete('/:id/images', requireAuth, wrap(async (req, res) => {
    const name = path.basename(String(req.query.file ?? ''));
    const row = db.prepare('SELECT i.id FROM post_images i JOIN posts p ON p.id=i.post_id WHERE i.filename=? AND p.id=? AND p.user_id=?')
      .get(name, req.params.id, req.userId);
    if (!row) throw new HttpError(404, 'Image not found');
    db.prepare('DELETE FROM post_images WHERE id=?').run(row.id);
    await fs.rm(path.join(config.uploadDir, name), { force: true });
    res.status(204).end();
  }));
  return r;
}
