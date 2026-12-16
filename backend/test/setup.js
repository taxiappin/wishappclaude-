import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

process.env.UPLOAD_DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'wish-up-'));
process.env.RATE_LIMIT_PER_MIN = '100000'; process.env.AUTH_RATE_LIMIT = '100000'; // tests create many users
