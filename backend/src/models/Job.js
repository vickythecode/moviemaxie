import mongoose from 'mongoose';

const jobSchema = new mongoose.Schema(
  {
    _id: { type: String }, // jobId (e.g. 'bootstrap_imdb_top250')
    status: { type: String, enum: ['queued', 'processing', 'done', 'failed'], default: 'queued', index: true },
    lockedAt: { type: Date, default: null, index: true },
    lockedBy: { type: String, default: null },
    attempts: { type: Number, default: 0 },
    lastError: { type: String, default: null },
    progress: { type: Number, default: 0 }, // 0..100
    startedAt: { type: Date, default: null },
    finishedAt: { type: Date, default: null },
    payload: { type: mongoose.Schema.Types.Mixed, default: {} },
  },
  { timestamps: true, versionKey: false }
);

export const Job = mongoose.model('Job', jobSchema);
