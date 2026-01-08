import dotenv from 'dotenv';
dotenv.config();

import { nanoid } from 'nanoid';
import { connectDB } from './src/config/db.js';
import { Job } from './src/models/Job.js';
import { Movie } from './src/models/Movie.js';
import { BOOTSTRAP_JOB_ID } from './src/services/jobQueue.js';
import { scrapeTop250Movies } from './src/services/imdbScraper.js';

const workerId = `worker_${nanoid(10)}`;
const LOCK_TIMEOUT_MS = Number(process.env.JOB_LOCK_TIMEOUT_MS || 10 * 60 * 1000); // default 10 min
const POLL_MS = Number(process.env.JOB_POLL_INTERVAL_MS || 2000);

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

async function requeueStaleJobs() {
  const staleBefore = new Date(Date.now() - LOCK_TIMEOUT_MS);
  await Job.updateMany(
    { status: 'processing', lockedAt: { $lt: staleBefore } },
    {
      $set: {
        status: 'queued',
        lockedAt: null,
        lockedBy: null,
        lastError: 'Re-queued stale lock',
      },
    }
  );
}

async function acquireNextJob() {
  const now = new Date();
  const staleBefore = new Date(Date.now() - LOCK_TIMEOUT_MS);

  const job = await Job.findOneAndUpdate(
    {
      status: 'queued',
      $or: [{ lockedAt: null }, { lockedAt: { $lt: staleBefore } }],
    },
    {
      $set: {
        status: 'processing',
        lockedAt: now,
        lockedBy: workerId,
        startedAt: now,
        lastError: null,
        progress: 0,
      },
      $inc: { attempts: 1 },
    },
    { new: true }
  );

  return job;
}

async function updateProgress(jobId, progress) {
  await Job.updateOne(
    { _id: jobId, lockedBy: workerId },
    { $set: { progress: Math.max(0, Math.min(100, Math.trunc(progress))), updatedAt: new Date() } }
  );
}

async function markDone(jobId, result = {}) {
  await Job.updateOne(
    { _id: jobId, lockedBy: workerId },
    {
      $set: {
        status: 'done',
        progress: 100,
        finishedAt: new Date(),
        lockedAt: null,
        lockedBy: null,
        lastError: null,
        payload: result,
      },
    }
  );
}

async function markFailed(jobId, err) {
  await Job.updateOne(
    { _id: jobId, lockedBy: workerId },
    {
      $set: {
        status: 'failed',
        finishedAt: new Date(),
        lockedAt: null,
        lockedBy: null,
        lastError: err?.message ? String(err.message) : String(err),
      },
    }
  );
}

async function processBootstrapJob(job) {
  console.log(`🧰 [${workerId}] Processing job: ${job._id}`);

  let lastProgressUpdateAt = 0;
  const movies = await scrapeTop250Movies({
    concurrency: 6,
    onProgress: async (done, total) => {
      const now = Date.now();
      if (now - lastProgressUpdateAt < 2000) return; // reduce DB writes
      lastProgressUpdateAt = now;
      const pct = Math.round((done / total) * 80); // scraping 0..80%
      await updateProgress(job._id, pct);
      console.log(`⏳ Scraping progress: ${done}/${total}`);
    },
  });

  await updateProgress(job._id, 85);

  const ops = movies
    .filter((m) => m && m.imdbId)
    .map((m) => ({
      updateOne: {
        filter: { imdbId: m.imdbId },
        update: {
          $set: {
            imdbId: m.imdbId,
            title: m.title,
            description: m.description || '',
            rating: m.rating ?? null,
            releaseDate: m.releaseDate ?? null,
            duration: m.duration ?? null,
            posterUrl: m.posterUrl || '',
            genres: Array.isArray(m.genres) ? m.genres : [],
          },
        },
        upsert: true,
      },
    }));

  if (ops.length > 0) {
    await Movie.bulkWrite(ops, { ordered: false });
  }

  await markDone(job._id, { insertedOrUpdated: ops.length, source: 'IMDb Top 250' });
  console.log(`✅ [${workerId}] Job done: ${job._id}. Upserted: ${ops.length}`);
}

async function main() {
  await connectDB(process.env.MONGO_URI);
  console.log(`✅ Worker connected to MongoDB as ${workerId}`);

  while (true) {
    try {
      await requeueStaleJobs();
      const job = await acquireNextJob();

      if (!job) {
        await sleep(POLL_MS);
        continue;
      }

      if (job._id === BOOTSTRAP_JOB_ID) {
        await processBootstrapJob(job);
      } else {
        console.log(`⚠️ Unknown job type: ${job._id}`);
        await markDone(job._id, { ignored: true });
      }
    } catch (err) {
      console.error(`❌ [${workerId}] Worker loop error:`, err);
      // no jobId here; just wait to avoid tight loop
      await sleep(1500);
    }
  }
}

main().catch((err) => {
  console.error('❌ Worker failed to start:', err);
  process.exit(1);
});
