import { asyncHandler } from '../utils/asyncHandler.js';
import { Movie } from '../models/Movie.js';
import { enqueueBootstrap, getBootstrapJob } from '../services/jobQueue.js';

function toInt(value, fallback) {
  const n = Number(value);
  return Number.isFinite(n) ? Math.trunc(n) : fallback;
}

function parsePagination(req) {
  const page = Math.max(1, toInt(req.query.page, 1));
  const limitRaw = toInt(req.query.limit, 12);
  const limit = Math.min(50, Math.max(1, limitRaw));
  const skip = (page - 1) * limit;
  return { page, limit, skip };
}

function jobSummary(job) {
  if (!job) return null;
  return {
    id: job._id,
    status: job.status,
    progress: job.progress ?? 0,
    attempts: job.attempts ?? 0,
    lastError: job.lastError ?? null,
    startedAt: job.startedAt ?? null,
    finishedAt: job.finishedAt ?? null,
    updatedAt: job.updatedAt ?? null,
  };
}

function sanitizeMovieInput(body) {
  const {
    imdbId,
    title,
    description,
    rating,
    releaseDate,
    duration,
    posterUrl,
    genres,
  } = body || {};

  const movie = {};

  if (imdbId !== undefined) movie.imdbId = String(imdbId).trim();
  if (title !== undefined) movie.title = String(title).trim();
  if (description !== undefined) movie.description = String(description);

  if (rating !== undefined && rating !== null && rating !== '') {
    const r = Number(rating);
    if (!Number.isFinite(r) || r < 0 || r > 10) throw new Error('rating must be a number between 0 and 10');
    movie.rating = r;
  } else if (rating === null || rating === '') {
    movie.rating = null;
  }

  if (releaseDate !== undefined && releaseDate !== null && releaseDate !== '') {
    const d = new Date(releaseDate);
    if (Number.isNaN(d.getTime())) throw new Error('releaseDate must be a valid date');
    movie.releaseDate = d;
  } else if (releaseDate === null || releaseDate === '') {
    movie.releaseDate = null;
  }

  if (duration !== undefined && duration !== null && duration !== '') {
    const minutes = Number(duration);
    if (!Number.isFinite(minutes) || minutes <= 0) throw new Error('duration must be a positive number (minutes)');
    movie.duration = Math.trunc(minutes);
  } else if (duration === null || duration === '') {
    movie.duration = null;
  }

  if (posterUrl !== undefined) movie.posterUrl = String(posterUrl).trim();

  if (genres !== undefined) {
    if (Array.isArray(genres)) movie.genres = genres.map((g) => String(g).trim()).filter(Boolean);
    else if (typeof genres === 'string') movie.genres = genres.split(',').map((g) => g.trim()).filter(Boolean);
    else movie.genres = [];
  }

  return movie;
}

export const getMovies = asyncHandler(async (req, res) => {
  const { page, limit, skip } = parsePagination(req);

  const total = await Movie.countDocuments();
  if (total === 0) {
    const job = await enqueueBootstrap({ payload: { requestedBy: 'auto' } });
    return res.status(202).json({
      movies: [],
      page,
      limit,
      total: 0,
      totalPages: 0,
      bootstrap: jobSummary(job),
      message: 'Movies are being bootstrapped from IMDb Top 250. Start the worker to process the job.',
    });
  }

  const movies = await Movie.find({})
    .sort({ title: 1 })
    .skip(skip)
    .limit(limit)
    .lean();

  return res.json({
    movies,
    page,
    limit,
    total,
    totalPages: Math.ceil(total / limit),
  });
});

export const getMovieById = asyncHandler(async (req, res) => {
  const movie = await Movie.findById(req.params.id).lean();
  if (!movie) return res.status(404).json({ message: 'Movie not found' });
  return res.json({ movie });
});

export const getSortedMovies = asyncHandler(async (req, res) => {
  const { page, limit, skip } = parsePagination(req);

  const by = String(req.query.by || req.query.sortBy || 'title');
  const order = String(req.query.order || 'asc').toLowerCase() === 'desc' ? -1 : 1;

  const fieldMap = {
    name: 'title',
    title: 'title',
    rating: 'rating',
    releaseDate: 'releaseDate',
    duration: 'duration',
  };

  const sortField = fieldMap[by] || 'title';
  const sort = { [sortField]: order, title: 1 };

  const total = await Movie.countDocuments();
  const movies = await Movie.find({}).sort(sort).skip(skip).limit(limit).lean();

  return res.json({
    movies,
    page,
    limit,
    total,
    totalPages: Math.ceil(total / limit),
    sort: { by: sortField, order: order === 1 ? 'asc' : 'desc' },
  });
});

export const searchMovies = asyncHandler(async (req, res) => {
  const { page, limit, skip } = parsePagination(req);
  const q = String(req.query.q || '').trim();

  if (!q) {
    return res.status(400).json({ message: 'Query param q is required' });
  }

  const filter = {
    $or: [
      { title: { $regex: q, $options: 'i' } },
      { description: { $regex: q, $options: 'i' } },
    ],
  };

  const total = await Movie.countDocuments(filter);
  const movies = await Movie.find(filter).sort({ title: 1 }).skip(skip).limit(limit).lean();

  return res.json({
    movies,
    page,
    limit,
    total,
    totalPages: Math.ceil(total / limit),
    q,
  });
});

export const createMovie = asyncHandler(async (req, res) => {
  let movieData;
  try {
    movieData = sanitizeMovieInput(req.body);
  } catch (err) {
    return res.status(400).json({ message: err.message });
  }

  if (!movieData.title) {
    return res.status(400).json({ message: 'title is required' });
  }

  const created = await Movie.create({
    ...movieData,
    createdBy: req.user.id,
  });

  return res.status(201).json({ movie: created });
});

export const updateMovie = asyncHandler(async (req, res) => {
  let update;
  try {
    update = sanitizeMovieInput(req.body);
  } catch (err) {
    return res.status(400).json({ message: err.message });
  }

  const movie = await Movie.findByIdAndUpdate(req.params.id, update, { new: true, runValidators: true });
  if (!movie) return res.status(404).json({ message: 'Movie not found' });
  return res.json({ movie });
});

export const deleteMovie = asyncHandler(async (req, res) => {
  const movie = await Movie.findByIdAndDelete(req.params.id);
  if (!movie) return res.status(404).json({ message: 'Movie not found' });
  return res.json({ message: 'Movie deleted' });
});

export const bootstrapMovies = asyncHandler(async (req, res) => {
  const force = String(req.query.force || '0') === '1';
  const job = await enqueueBootstrap({ force, payload: { requestedBy: req.user?.id || 'admin' } });
  return res.status(202).json({ bootstrap: jobSummary(job) });
});

export const bootstrapStatus = asyncHandler(async (req, res) => {
  const job = await getBootstrapJob();
  return res.json({ bootstrap: jobSummary(job) });
});
