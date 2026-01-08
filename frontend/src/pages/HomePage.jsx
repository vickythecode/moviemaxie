import { useEffect, useState } from "react";
import {
  Alert,
  Box,
  CircularProgress,
  Container,
  FormControl,
  Grid,
  InputLabel,
  MenuItem,
  Select,
  Stack,
  Typography,
} from "@mui/material";

import api from "../api/axios";
import MovieCard from "../components/MovieCard";
import Pager from "../components/Pager";
import { useMovies } from "../contexts/MovieContext";

export default function HomePage() {
  const {
    movies,
    setMovies,
    pagination,
    setPagination,
    bootstrap,
    setBootstrap,
  } = useMovies();

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [sortBy, setSortBy] = useState("rating");
  const [order, setOrder] = useState("desc");

  const page = pagination.page;
  const limit = pagination.limit;

  async function fetchMovies({
    page: p = 1,
    sortBy: sb = sortBy,
    order: ord = order,
  } = {}) {
    setLoading(true);
    setError("");

    try {
      const url = sb ? "/movies/sorted" : "/movies";

      const { data } = await api.get(url, {
        params: sb
          ? { by: sb, order: ord, page: p, limit }
          : { page: p, limit },
      });

      setMovies(data.movies || []);
      setPagination({
        page: data.page || p,
        limit: data.limit || limit,
        total: data.total || 0,
        totalPages: data.totalPages || 0,
      });

      setBootstrap(data.bootstrap || null);
    } catch (err) {
      setError(
        err?.response?.data?.message || err.message || "Failed to load movies"
      );
    } finally {
      setLoading(false);
    }
  }

  async function refreshBootstrapStatus() {
    try {
      const { data } = await api.get("/movies/bootstrap/status");
      setBootstrap(data.bootstrap || null);
    } catch {}
  }

  useEffect(() => {
    fetchMovies({ page: 1 });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sortBy, order]);

  useEffect(() => {
    if (!bootstrap || bootstrap.status === "done") return;
    const t = setInterval(refreshBootstrapStatus, 3000);
    return () => clearInterval(t);
  }, [bootstrap?.status]);

  return (
    <Container
      maxWidth="lg"
      disableGutters
      sx={{ py: 4, px: 2, overflowX: "hidden" }}
    >
      <Stack spacing={2}>
        <Typography variant="h4">Top Movies</Typography>

        <Stack direction={{ xs: "column", sm: "row" }} spacing={2}>
          <FormControl sx={{ minWidth: 220 }}>
            <InputLabel>Sort By</InputLabel>
            <Select
              label="Sort By"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
            >
              <MenuItem value="title">Title</MenuItem>
              <MenuItem value="rating">Rating</MenuItem>
              <MenuItem value="releaseDate">Release Date</MenuItem>
              <MenuItem value="duration">Duration</MenuItem>
            </Select>
          </FormControl>

          <FormControl sx={{ minWidth: 160 }}>
            <InputLabel>Order</InputLabel>
            <Select
              label="Order"
              value={order}
              onChange={(e) => setOrder(e.target.value)}
            >
              <MenuItem value="asc">ASC</MenuItem>
              <MenuItem value="desc">DESC</MenuItem>
            </Select>
          </FormControl>
        </Stack>

        {bootstrap && bootstrap.status !== "done" && (
          <Alert severity="info">
            Bootstrap status: <b>{bootstrap.status}</b> (progress:{" "}
            {bootstrap.progress ?? 0}%)
          </Alert>
        )}

        {error && <Alert severity="error">{error}</Alert>}

        {loading ? (
          <Box sx={{ display: "flex", justifyContent: "center", py: 6 }}>
            <CircularProgress />
          </Box>
        ) : (
          <>
            {/* 🔥 RESPONSIVE GRID FIX */}
            <Grid
              container
              spacing={2}
              sx={{
                // Mobile fix
                marginX: { xs: 0, sm: "-16px" },
                width: { xs: "100%", sm: "calc(100% + 32px)" },
                gap: { xs: 2, sm: 0 },
                justifyContent: { xs: "center", sm: "flex-start" },
              }}
            >
              {movies.map((m) => (
                <Grid
                  item
                  key={m._id}
                  xs={12} sm={6} md={4} lg={3}
                >
                  <MovieCard movie={m} />
                </Grid>
              ))}
            </Grid>

            <Pager
              page={pagination.page}
              totalPages={pagination.totalPages}
              onChange={(newPage) => {
                setPagination((prev) => ({ ...prev, page: newPage }));
                fetchMovies({ page: newPage });
              }}
            />
          </>
        )}
      </Stack>
    </Container>
  );
}
