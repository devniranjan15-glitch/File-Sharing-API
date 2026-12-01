import { Router } from 'express';
import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import File from '../models/File.js';
import ShareLink from '../models/ShareLink.js';
import { auth } from '../middleware/auth.js';
const router = Router();
const hash = value => crypto.createHash('sha256').update(value).digest('hex');
router.post('/', auth, async (req, res, next) => {
  try {
    const { fileId, expiresInMinutes = 60, password } = req.body;
    const file = await File.findOne({ _id: fileId, owner: req.user.id, isDeleted: false });
    if (!file) return res.status(404).json({ message: 'File not found' });
    const minutes = Number(expiresInMinutes); if (!Number.isFinite(minutes) || minutes < 1 || minutes > 10080) return res.status(400).json({ message: 'Expiry must be between 1 and 10080 minutes' });
    const token = crypto.randomBytes(32).toString('hex');
    await ShareLink.create({ file: file.id, owner: req.user.id, tokenHash: hash(token), expiresAt: new Date(Date.now()+minutes*60000), passwordHash: password ? await bcrypt.hash(password, 10) : undefined });
    res.status(201).json({ message: 'Share link created', url: `${process.env.PUBLIC_BASE_URL || 'http://localhost:5000'}/api/shares/${token}`, expiresAt: new Date(Date.now()+minutes*60000), passwordProtected: Boolean(password) });
  } catch(e) { next(e); }
});
router.get('/:token', async (req, res, next) => {
  try {
    const share = await ShareLink.findOne({ tokenHash: hash(req.params.token), revoked: false }).populate('file');
    if (!share || !share.file || share.file.isDeleted || share.expiresAt <= new Date()) return res.status(404).json({ message: 'Share link is invalid or expired' });
    if (share.passwordHash) { const supplied = req.query.password || req.headers['x-share-password']; if (!supplied || !(await bcrypt.compare(String(supplied), share.passwordHash))) return res.status(401).json({ message: 'Valid share password required' }); }
    const file = share.file; res.download(file.storagePath, file.originalName);
  } catch(e) { next(e); }
});
router.delete('/:id', auth, async (req, res, next) => { try { const s = await ShareLink.findOneAndUpdate({ _id: req.params.id, owner: req.user.id }, { revoked: true }, { new: true }); if (!s) return res.status(404).json({ message: 'Share link not found' }); res.json({ message: 'Share link revoked' }); } catch(e) { next(e); } });
export default router;
