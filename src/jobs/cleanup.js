import cron from 'node-cron';
import ShareLink from '../models/ShareLink.js';
import File from '../models/File.js';
import { removeStoredFile } from '../services/storage.js';
export function startCleanupJob() {
  cron.schedule(process.env.CLEANUP_CRON || '0 * * * *', async () => {
    try {
      await ShareLink.deleteMany({ $or: [{ expiresAt: { $lte: new Date() } }, { revoked: true }] });
      const oldDeleted = await File.find({ isDeleted: true, deletedAt: { $lte: new Date(Date.now()-24*60*60*1000) } });
      for (const file of oldDeleted) { await removeStoredFile(file.storedName); await file.deleteOne(); }
      console.log(`Cleanup completed. Removed ${oldDeleted.length} deleted file records.`);
    } catch (error) { console.error('Cleanup job failed:', error); }
  });
}
