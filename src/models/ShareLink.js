import mongoose from 'mongoose';
const shareLinkSchema = new mongoose.Schema({
  file: { type: mongoose.Schema.Types.ObjectId, ref: 'File', required: true, index: true },
  owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  tokenHash: { type: String, required: true, unique: true },
  expiresAt: { type: Date, required: true, index: true },
  passwordHash: String,
  revoked: { type: Boolean, default: false }
}, { timestamps: true });
export default mongoose.model('ShareLink', shareLinkSchema);
