import { useState } from 'react';
import { Alert, Button, Container, Paper, Stack, TextField, Typography } from '@mui/material';
import { useNavigate } from 'react-router-dom';
import api from '../api/axios';

export default function AddMoviePage() {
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

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const setField = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));

  const onSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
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

      await api.post('/movies', payload);
      navigate('/admin');
    } catch (err) {
      setError(err?.response?.data?.message || err.message || 'Create failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Container sx={{ py: 4, maxWidth: 720 }}>
      <Paper sx={{ p: 3 }}>
        <Stack spacing={2} component="form" onSubmit={onSubmit}>
          <Typography variant="h5">Add Movie</Typography>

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

          <Button type="submit" variant="contained" disabled={loading}>
            {loading ? 'Saving...' : 'Save'}
          </Button>
        </Stack>
      </Paper>
    </Container>
  );
}
