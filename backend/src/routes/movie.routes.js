import { Router } from 'express';
import {
  bootstrapMovies,
  bootstrapStatus,
  createMovie,
  deleteMovie,
  getMovieById,
  getMovies,
  getSortedMovies,
  searchMovies,
  updateMovie,
} from '../controllers/movie.controller.js';
import { requireAuth } from '../middleware/auth.js';
import { requireRole } from '../middleware/requireRole.js';

const router = Router();

// Bootstrap queue endpoints (status is public; trigger is admin)
router.get('/bootstrap/status', bootstrapStatus);
router.post('/bootstrap', requireAuth, requireRole('admin'), bootstrapMovies);

// Public endpoints
router.get('/', getMovies);
router.get('/sorted', getSortedMovies);
router.get('/search', searchMovies);
router.get('/:id', getMovieById);

// Admin endpoints
router.post('/', requireAuth, requireRole('admin'), createMovie);
router.put('/:id', requireAuth, requireRole('admin'), updateMovie);
router.delete('/:id', requireAuth, requireRole('admin'), deleteMovie);

export default router;
