import { Router } from 'express';
import multer from 'multer';
import crypto from 'node:crypto';
import path from 'node:path';
import fs from 'node:fs';
import File from '../models/File.js';
import User from '../models/User.js';
import ShareLink from '../models/ShareLink.js';
import { auth } from '../middleware/auth.js';
import { removeStoredFile, storagePath } from '../services/storage.js';
const router = Router();
const maxBytes = Number(process.env.MAX_FILE_SIZE_MB || 10) * 1024 * 1024;
const allowed = new Set(['application/pdf','image/jpeg','image/png','image/gif','text/plain','application/zip','application/vnd.openxmlformats-officedocument.wordprocessingml.document']);
const upload = multer({ dest: process.env.UPLOAD_DIR || 'uploads', limits: { fileSize: maxBytes, files: 1 }, fileFilter: (req, file, cb) => cb(null, allowed.has(file.mimetype)) });
router.use(auth);
router.post('/upload', upload.single('file'), async (req, res, next) => {
  try {
    if (!req.file) return res.status(400).json({ message: 'Attach one supported file using form field "file"' });
    const user = await User.findById(req.user.id);
    if (user.storageUsed + req.file.size > user.storageQuota) { await fs.promises.rm(req.file.path, { force: true }); return res.status(413).json({ message: 'Storage quota exceeded' }); }
    const storedName = `${crypto.randomUUID()}${path.extname(req.file.originalname).slice(0, 12)}`;
    const target = storagePath(storedName); await fs.promises.rename(req.file.path, target);
    const file = await File.create({ owner: user.id, originalName: path.basename(req.file.originalname), storedName, mimeType: req.file.mimetype, size: req.file.size, storagePath: target });
    user.storageUsed += file.size; await user.save();
    res.status(201).json({ message: 'File uploaded', file });
  } catch (e) { if (req.file?.path) await fs.promises.rm(req.file.path, { force: true }); next(e); }
});
router.get('/', async (req, res, next) => { try { const files = await File.find({ owner: req.user.id, isDeleted: false }).sort({ createdAt: -1 }); res.json({ count: files.length, files }); } catch(e) { next(e); } });
router.get('/:id/download', async (req, res, next) => {
  try { const file = await File.findOne({ _id: req.params.id, owner: req.user.id, isDeleted: false }); if (!file) return res.status(404).json({ message: 'File not found' });
    res.setHeader('Content-Type', file.mimeType); res.setHeader('Content-Disposition', `attachment; filename="${encodeURIComponent(file.originalName)}"`); res.setHeader('Content-Length', file.size);
    const stream = fs.createReadStream(file.storagePath); stream.on('error', next); stream.pipe(res);
  } catch(e) { next(e); }
});
router.delete('/:id', async (req, res, next) => {
  try { const file = await File.findOne({ _id: req.params.id, owner: req.user.id, isDeleted: false }); if (!file) return res.status(404).json({ message: 'File not found' });
    file.isDeleted = true; file.deletedAt = new Date(); await file.save(); await ShareLink.updateMany({ file: file.id }, { revoked: true });
    await User.updateOne({ _id: req.user.id }, { $inc: { storageUsed: -file.size } }); await removeStoredFile(file.storedName); res.json({ message: 'File deleted' });
  } catch(e) { next(e); }
});
router.get('/usage', async (req, res, next) => { try { const u = await User.findById(req.user.id).select('storageUsed storageQuota'); res.json({ usedBytes: u.storageUsed, quotaBytes: u.storageQuota, remainingBytes: Math.max(0, u.storageQuota-u.storageUsed) }); } catch(e) { next(e); } });
export default router;
