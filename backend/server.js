import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import roomHandler from '../api/rooms.js';

const app = express();
const port = process.env.PORT || 3001;
const distPath = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../dist');

app.use(express.json());
app.all('/api/rooms', roomHandler);
app.get('/health', (_req, res) => res.json({ ok: true }));

if (process.env.NODE_ENV === 'production') {
  app.use(express.static(distPath));
  app.get(/.*/, (_req, res) => res.sendFile(path.join(distPath, 'index.html')));
}

app.listen(port, () => console.log(`ARC STUDY API listening on ${port}`));
