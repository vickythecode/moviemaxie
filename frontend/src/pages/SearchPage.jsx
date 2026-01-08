import { useEffect, useState } from 'react';
import {
  Alert,
  Box,
  Button,
  CircularProgress,
  Container,
  Grid,
  Stack,
  TextField,
  Typography,
} from '@mui/material';

import api from '../api/axios';
import MovieCard from '../components/MovieCard';
import Pager from '../components/Pager';

export default function SearchPage() {
  const [q, setQ] = useState('');
  const [movies, setMovies] = useState([]);
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 12,
    total: 0,
    totalPages: 0,
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function search(query, page = 1) {
    if (!query) {
      setMovies([]);
      setPagination((p) => ({ ...p, total: 0, totalPages: 0 }));
      return;
    }

    setLoading(true);
    setError('');

    try {
      const { data } = await api.get('/movies/search', {
        params: { q: query, page, limit: pagination.limit },
      });

      setMovies(data.movies || []);
      setPagination({
        page: data.page,
        limit: data.limit,
        total: data.total,
        totalPages: data.totalPages,
      });
    } catch (err) {
      setError(err?.response?.data?.message || err.message || 'Search failed');
    } finally {
      setLoading(false);
    }
  }

  // 🔥 SEARCH ON TYPING (with small debounce)
  useEffect(() => {
    const query = q.trim();
    setPagination((p) => ({ ...p, page: 1 }));

    const t = setTimeout(() => {
      search(query, 1);
    }, 300); // debounce

    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q]);

  // pagination support
  useEffect(() => {
    if (pagination.page > 1) {
      search(q.trim(), pagination.page);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pagination.page]);

  return (
    <Container sx={{ py: 4 }}>
      <Stack spacing={2}>
        <Typography variant="h4">Search</Typography>

        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
          <TextField
            fullWidth
            label="Search by title or description"
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
          <Button
            variant="outlined"
            onClick={() => {
              setQ('');
              setMovies([]);
              setPagination((p) => ({ ...p, total: 0, totalPages: 0 }));
            }}
          >
            Clear
          </Button>
        </Stack>

        {q && (
          <Typography variant="body2" color="text.secondary">
            Results for: <b>{q}</b> (total: {pagination.total})
          </Typography>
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
                <Grid item key={m._id} xs={12} sm={6} md={4} lg={3}>
                  <MovieCard movie={m} />
                </Grid>
              ))}
            </Grid>

            {pagination.totalPages > 1 && (
              <Pager
                page={pagination.page}
                totalPages={pagination.totalPages}
                onChange={(newPage) =>
                  setPagination((p) => ({ ...p, page: newPage }))
                }
              />
            )}
          </>
        )}
      </Stack>
    </Container>
  );
}
