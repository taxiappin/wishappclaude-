import http from 'node:http';
import { config } from './config.js';
import { openDb } from './db.js';
import { createHub } from './hub.js';
import { createApp } from './app.js';
import { startJobs } from './jobs.js';

const db = openDb();
const hub = createHub(db);
const app = createApp({ db, hub });
const server = http.createServer(app);
hub.attach(server);
const timer = startJobs(db, app.log ?? console);

server.listen(config.port, () => console.log(`Wishapp API on :${config.port}`));

let shuttingDown = false;
const shutdown = (signal) => {
  if (shuttingDown) return;
  shuttingDown = true;
  console.log(`${signal} received, shutting down gracefully...`);
  clearInterval(timer);
  server.close(() => {
    db.close();
    console.log('Server closed.');
    process.exit(0);
  });
  setTimeout(() => {
    console.error('Forced shutdown after 10s timeout');
    process.exit(1);
  }, 10000).unref();
};
process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));
