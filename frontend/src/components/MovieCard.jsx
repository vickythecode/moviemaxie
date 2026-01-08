import { Card, CardActionArea, CardContent, CardMedia, Stack, Typography } from '@mui/material';
import { Link as RouterLink } from 'react-router-dom';

function formatDate(d) {
  if (!d) return '';
  const date = new Date(d);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleDateString();
}

export default function MovieCard({ movie }) {
  return (
    <Card>
      <CardActionArea component={RouterLink} to={`/movies/${movie._id}`}>
        {movie.posterUrl ? (
          <CardMedia component="img" height="280" image={movie.posterUrl} alt={movie.title} />
        ) : (
          <CardMedia
            component="div"
            sx={{ height: 280, display: 'flex', alignItems: 'center', justifyContent: 'center' }}
          >
            <Typography variant="body2">No poster</Typography>
          </CardMedia>
        )}

        <CardContent>
          <Typography variant="h6" gutterBottom noWrap>
            {movie.title}
          </Typography>

          <Stack direction="row" spacing={2}>
            <Typography variant="body2">⭐ {movie.rating ?? 'N/A'}</Typography>
            <Typography variant="body2">🗓 {formatDate(movie.releaseDate) || 'N/A'}</Typography>
            <Typography variant="body2">⏱ {movie.duration ? `${movie.duration}m` : 'N/A'}</Typography>
          </Stack>

          {movie.genres?.length ? (
            <Typography variant="caption" color="text.secondary">
              {movie.genres.join(', ')}
            </Typography>
          ) : null}
        </CardContent>
      </CardActionArea>
    </Card>
  );
}
