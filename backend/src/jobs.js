import { config } from './config.js';
import { removeFiles } from './services/images.js';

/** Expired posts are already invisible (every query filters expires_at). This hard-deletes them after the retention window. */
export function purgeExpired(db, now = Date.now()) {
  const cutoff = now - config.retentionDays * 86400000;
  const files = db.prepare('SELECT filename FROM post_images WHERE post_id IN (SELECT id FROM posts WHERE expires_at<?)').all(cutoff).map((x) => x.filename);
  const n = db.prepare('DELETE FROM posts WHERE expires_at<?').run(cutoff).changes;
  removeFiles(files);
  return n;
}

export function startJobs(db, log) {
  const run = () => { try { const n = purgeExpired(db); if (n) log.info({ purged: n }, 'purged expired posts'); } catch (e) { log.error(e); } };
  run();
  return setInterval(run, 6 * 3600 * 1000).unref();
}
