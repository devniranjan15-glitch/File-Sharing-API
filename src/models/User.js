import mongoose from 'mongoose';
const userSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, maxlength: 80 },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  password: { type: String, required: true, minlength: 8 },
  storageUsed: { type: Number, default: 0, min: 0 },
  storageQuota: { type: Number, default: () => Number(process.env.USER_STORAGE_QUOTA_MB || 100) * 1024 * 1024 }
}, { timestamps: true });
export default mongoose.model('User', userSchema);
