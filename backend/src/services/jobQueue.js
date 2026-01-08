import { Job } from '../models/Job.js';

export const BOOTSTRAP_JOB_ID = 'bootstrap_imdb_top250';

export async function enqueueBootstrap({ force = false, payload = {} } = {}) {
  const now = new Date();

  if (force) {
    await Job.updateOne(
      { _id: BOOTSTRAP_JOB_ID },
      {
        $set: {
          status: 'queued',
          lockedAt: null,
          lockedBy: null,
          attempts: 0,
          lastError: null,
          progress: 0,
          startedAt: null,
          finishedAt: null,
          payload,
          updatedAt: now,
        },
        $setOnInsert: { createdAt: now },
      },
      { upsert: true }
    );
    return Job.findById(BOOTSTRAP_JOB_ID).lean();
  }

  const existing = await Job.findById(BOOTSTRAP_JOB_ID).lean();
  if (!existing) {
    await Job.create({
      _id: BOOTSTRAP_JOB_ID,
      status: 'queued',
      payload,
      progress: 0,
      attempts: 0,
      createdAt: now,
      updatedAt: now,
    });
    return Job.findById(BOOTSTRAP_JOB_ID).lean();
  }

  if (existing.status === 'failed') {
    await Job.updateOne(
      { _id: BOOTSTRAP_JOB_ID },
      {
        $set: {
          status: 'queued',
          lockedAt: null,
          lockedBy: null,
          lastError: null,
          progress: 0,
          startedAt: null,
          finishedAt: null,
          payload: { ...existing.payload, ...payload },
          updatedAt: now,
        },
      }
    );
    return Job.findById(BOOTSTRAP_JOB_ID).lean();
  }

  // queued, processing, done => no change
  return existing;
}

export async function getBootstrapJob() {
  return Job.findById(BOOTSTRAP_JOB_ID).lean();
}
