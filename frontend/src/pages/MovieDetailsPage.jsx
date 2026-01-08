import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import {
  Alert,
  Box,
  Chip,
  CircularProgress,
  Container,
  Stack,
  Typography,
} from '@mui/material';

import api from '../api/axios';

function formatDate(d) {
  if (!d) return 'N/A';
  const date = new Date(d);
  if (Number.isNaN(date.getTime())) return 'N/A';
  return date.toLocaleDateString();
}

export default function MovieDetailsPage() {
  const { id } = useParams();
  const [movie, setMovie] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    async function load() {
      setLoading(true);
      setError('');
      try {
        const { data } = await api.get(`/movies/${id}`);
        setMovie(data.movie);
      } catch (err) {
        setError(err?.response?.data?.message || err.message || 'Failed to load movie');
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [id]);

  return (
    <Container sx={{ py: 4 }}>
      {loading ? (
        <Box sx={{ display: 'flex', justifyContent: 'center', py: 6 }}>
          <CircularProgress />
        </Box>
      ) : error ? (
        <Alert severity="error">{error}</Alert>
      ) : movie ? (
        <Stack spacing={2}>
          <Typography variant="h4">{movie.title}</Typography>

          {movie.posterUrl ? (
            <Box component="img" src={movie.posterUrl} alt={movie.title} sx={{ maxWidth: 320, borderRadius: 1 }} />
          ) : null}

          <Stack direction="row" spacing={2} flexWrap="wrap">
            <Chip label={`Rating: ${movie.rating ?? 'N/A'}`} />
            <Chip label={`Release: ${formatDate(movie.releaseDate)}`} />
            <Chip label={`Duration: ${movie.duration ? `${movie.duration}m` : 'N/A'}`} />
            {movie.imdbId ? <Chip label={`IMDb: ${movie.imdbId}`} /> : null}
          </Stack>

          {movie.genres?.length ? (
            <Stack direction="row" spacing={1} flexWrap="wrap">
              {movie.genres.map((g) => (
                <Chip key={g} label={g} variant="outlined" />
              ))}
            </Stack>
          ) : null}

          <Typography variant="body1" sx={{ whiteSpace: 'pre-wrap' }}>
            {movie.description || 'No description'}
          </Typography>
        </Stack>
      ) : null}
    </Container>
  );
}
