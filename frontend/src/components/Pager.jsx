import { Pagination, Stack } from '@mui/material';

export default function Pager({ page, totalPages, onChange }) {
  if (!totalPages || totalPages <= 1) return null;

  return (
    <Stack alignItems="center" sx={{ my: 3 }}>
      <Pagination
        count={totalPages}
        page={page}
        onChange={(_, value) => onChange(value)}
        color="primary"
      />
    </Stack>
  );
}
