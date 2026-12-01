import 'dotenv/config';
import app from './app.js';
import { connectDB } from './config/db.js';
import { ensureStorage } from './services/storage.js';
import { startCleanupJob } from './jobs/cleanup.js';
const port = process.env.PORT || 5000;
try { ensureStorage(); await connectDB(); startCleanupJob(); app.listen(port, () => console.log(`File Sharing API running at http://localhost:${port}`)); }
catch (error) { console.error('Server startup failed:', error.message); process.exit(1); }
