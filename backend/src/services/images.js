import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import { config } from '../config.js';

/** Identify real image type from magic bytes — never trust client MIME/extension. */
export function sniffImage(buf) {
  if (buf.length > 12 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return 'jpg';
  if (buf.length > 8 && buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return 'png';
  if (buf.length > 12 && buf.toString('ascii', 0, 4) === 'RIFF' && buf.toString('ascii', 8, 12) === 'WEBP') return 'webp';
  return null;
}

export function removeFiles(names) {
  for (const n of names) fs.rm(path.join(config.uploadDir, path.basename(n)), { force: true }, () => {});
}

/**
 * Re-encode as WebP: drops EXIF/GPS and any appended payload, applies camera rotation,
 * caps the longest side at 1600px. Throws if the bytes aren't a decodable image.
 */
export async function normalizeImage(buf) {
  return sharp(buf, { limitInputPixels: 40_000_000 }).rotate()
    .resize({ width: 1600, height: 1600, fit: 'inside', withoutEnlargement: true })
    .webp({ quality: 82 }).toBuffer();
}
