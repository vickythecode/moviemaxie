import { useEffect, useState } from 'react';
import {
  Alert,
  Box,
  Button,
  CircularProgress,
  Container,
  Grid,
  Paper,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import { Link as RouterLink } from 'react-router-dom';

import api from '../api/axios';
import Pager from '../components/Pager';

export default function AdminDashboard() {
  const [movies, setMovies] = useState([]);
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 12,
    total: 0,
    totalPages: 0,
  });
  const [bootstrap, setBootstrap] = useState(null);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // 🔥 NEW: search state
  const [query, setQuery] = useState('');
  const [isSearching, setIsSearching] = useState(false);

  async function load(page = 1) {
    setLoading(true);
    setError('');
    try {
      const { data } = await api.get('/movies', {
        params: { page, limit: pagination.limit },
      });

      setMovies(data.movies || []);
      setPagination({
        page: data.page || page,
        limit: data.limit || pagination.limit,
        total: data.total || 0,
        totalPages: data.totalPages || 0,
      });

      if (data.bootstrap) setBootstrap(data.bootstrap);
    } catch (err) {
      setError(err?.response?.data?.message || err.message || 'Failed to load movies');
    } finally {
      setLoading(false);
    }
  }

  // 🔥 NEW: search loader
  async function search(page = 1) {
    if (!query.trim()) {
      setIsSearching(false);
      load(1);
      return;
    }

    setLoading(true);
    setError('');
    setIsSearching(true);

    try {
      const { data } = await api.get('/movies/search', {
        params: { q: query, page, limit: pagination.limit },
      });

      setMovies(data.movies || []);
      setPagination({
        page: data.page || page,
        limit: data.limit || pagination.limit,
        total: data.total || 0,
        totalPages: data.totalPages || 0,
      });
    } catch (err) {
      setError(err?.response?.data?.message || err.message || 'Search failed');
    } finally {
      setLoading(false);
    }
  }

  async function refreshBootstrap() {
    try {
      const { data } = await api.get('/movies/bootstrap/status');
      setBootstrap(data.bootstrap || null);
    } catch {}
  }

  async function triggerBootstrap(force = false) {
    setError('');
    try {
      const { data } = await api.post('/movies/bootstrap', null, {
        params: { force: force ? 1 : 0 },
      });
      setBootstrap(data.bootstrap);
    } catch (err) {
      setError(err?.response?.data?.message || err.message || 'Failed to trigger bootstrap');
    }
  }

  async function removeMovie(id) {
    const ok = window.confirm('Delete this movie?');
    if (!ok) return;

    setError('');
    try {
      await api.delete(`/movies/${id}`);
      isSearching ? search(pagination.page) : load(pagination.page);
    } catch (err) {
      setError(err?.response?.data?.message || err.message || 'Delete failed');
    }
  }

  useEffect(() => {
    load(1);
    refreshBootstrap();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!bootstrap || bootstrap.status === 'done') return;
    const t = setInterval(refreshBootstrap, 3000);
    return () => clearInterval(t);
  }, [bootstrap?.status]);

  return (
    <Container sx={{ py: 4 }}>
      <Stack spacing={2}>
        {/* Header */}
        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} alignItems="center">
          <Typography variant="h4" sx={{ flexGrow: 1 }}>
            Admin Dashboard
          </Typography>

          <Button variant="contained" component={RouterLink} to="/admin/add">
            Add Movie
          </Button>
          <Button variant="outlined" onClick={() => triggerBootstrap(false)}>
            Bootstrap IMDb Top 250
          </Button>
          <Button variant="outlined" color="warning" onClick={() => triggerBootstrap(true)}>
            Force Re-Bootstrap
          </Button>
        </Stack>

        {/* 🔥 NEW: Search Bar */}
        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
          <TextField
            fullWidth
            label="Search movie by title or description"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') search(1);
            }}
          />
          <Button variant="contained" onClick={() => search(1)}>
            Search
          </Button>
          {isSearching && (
            <Button variant="outlined" onClick={() => {
              setQuery('');
              setIsSearching(false);
              load(1);
            }}>
              Clear
            </Button>
          )}
        </Stack>

        {bootstrap && (
          <Alert severity="info">
            Bootstrap status: <b>{bootstrap.status}</b> (progress {bootstrap.progress ?? 0}%)
            {bootstrap.lastError ? ` — lastError: ${bootstrap.lastError}` : ''}
          </Alert>
        )}

        {error && <Alert severity="error">{error}</Alert>}

        {loading ? (
          <Box sx={{ display: 'flex', justifyContent: 'center', py: 6 }}>
            <CircularProgress />
          </Box>
        ) : (
          <>
            <Grid container spacing={2}>
              {movies.map((m) => (
                <Grid item key={m._id} xs={12} md={6}>
                  <Paper sx={{ p: 2 }}>
                    <Stack direction="row" spacing={2} alignItems="center">
                      <Box sx={{ flexGrow: 1 }}>
                        <Typography variant="h6">{m.title}</Typography>
                        <Typography variant="body2" color="text.secondary">
                          ⭐ {m.rating ?? 'N/A'} • ⏱ {m.duration ? `${m.duration}m` : 'N/A'}
                        </Typography>
                      </Box>

                      <Button
                        component={RouterLink}
                        to={`/admin/edit/${m._id}`}
                        variant="outlined"
                      >
                        Edit
                      </Button>
                      <Button
                        color="error"
                        variant="outlined"
                        onClick={() => removeMovie(m._id)}
                      >
                        Delete
                      </Button>
                    </Stack>
                  </Paper>
                </Grid>
              ))}
            </Grid>

            <Pager
              page={pagination.page}
              totalPages={pagination.totalPages}
              onChange={(newPage) => {
                setPagination((p) => ({ ...p, page: newPage }));
                isSearching ? search(newPage) : load(newPage);
              }}
            />
          </>
        )}
      </Stack>
    </Container>
  );
}
