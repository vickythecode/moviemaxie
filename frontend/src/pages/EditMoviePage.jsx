import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Alert, Box, Button, CircularProgress, Container, Paper, Stack, TextField, Typography } from '@mui/material';
import api from '../api/axios';

function toDateInputValue(date) {
  if (!date) return '';
  const d = new Date(date);
  if (Number.isNaN(d.getTime())) return '';
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

export default function EditMoviePage() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    title: '',
    description: '',
    rating: '',
    releaseDate: '',
    duration: '',
    posterUrl: '',
    genres: '',
  });

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const setField = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));

  useEffect(() => {
    async function load() {
      setLoading(true);
      setError('');
      try {
        const { data } = await api.get(`/movies/${id}`);
        const m = data.movie;

        setForm({
          title: m.title || '',
          description: m.description || '',
          rating: m.rating ?? '',
          releaseDate: toDateInputValue(m.releaseDate),
          duration: m.duration ?? '',
          posterUrl: m.posterUrl || '',
          genres: Array.isArray(m.genres) ? m.genres.join(', ') : '',
        });
      } catch (err) {
        setError(err?.response?.data?.message || err.message || 'Failed to load movie');
      } finally {
        setLoading(false);
      }
    }

    load();
  }, [id]);

  const onSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');

    try {
      const payload = {
        title: form.title,
        description: form.description,
        rating: form.rating === '' ? null : Number(form.rating),
        releaseDate: form.releaseDate || null,
        duration: form.duration === '' ? null : Number(form.duration),
        posterUrl: form.posterUrl,
        genres: form.genres,
      };

      await api.put(`/movies/${id}`, payload);
      navigate('/admin');
    } catch (err) {
      setError(err?.response?.data?.message || err.message || 'Update failed');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Container sx={{ py: 4, maxWidth: 720 }}>
      <Paper sx={{ p: 3 }}>
        {loading ? (
          <Box sx={{ display: 'flex', justifyContent: 'center', py: 6 }}>
            <CircularProgress />
          </Box>
        ) : (
          <Stack spacing={2} component="form" onSubmit={onSubmit}>
            <Typography variant="h5">Edit Movie</Typography>

            {error ? <Alert severity="error">{error}</Alert> : null}

            <TextField label="Title" required value={form.title} onChange={setField('title')} />
            <TextField
              label="Description"
              multiline
              minRows={3}
              value={form.description}
              onChange={setField('description')}
            />
            <TextField label="Rating (0-10)" value={form.rating} onChange={setField('rating')} />
            <TextField
              label="Release Date"
              type="date"
              InputLabelProps={{ shrink: true }}
              value={form.releaseDate}
              onChange={setField('releaseDate')}
            />
            <TextField label="Duration (minutes)" value={form.duration} onChange={setField('duration')} />
            <TextField label="Poster URL" value={form.posterUrl} onChange={setField('posterUrl')} />
            <TextField
              label="Genres (comma-separated)"
              value={form.genres}
              onChange={setField('genres')}
            />

            <Button type="submit" variant="contained" disabled={saving}>
              {saving ? 'Saving...' : 'Save changes'}
            </Button>
          </Stack>
        )}
      </Paper>
    </Container>
  );
}
