import fs from 'node:fs';
import path from 'node:path';
import { pipeline } from 'node:stream/promises';
const root = path.resolve(process.env.UPLOAD_DIR || 'uploads');
export function ensureStorage() { fs.mkdirSync(root, { recursive: true }); }
export function storagePath(name) { return path.join(root, path.basename(name)); }
export async function removeStoredFile(name) { await fs.promises.rm(storagePath(name), { force: true }); }
export async function streamStoredFile(name, res) { await pipeline(fs.createReadStream(storagePath(name)), res); }
export function createReadStream(name) { return fs.createReadStream(storagePath(name)); }
