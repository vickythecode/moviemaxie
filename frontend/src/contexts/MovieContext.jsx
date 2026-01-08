import { createContext, useContext, useMemo, useState } from 'react';

const MovieContext = createContext(null);

export function MovieProvider({ children }) {
  const [movies, setMovies] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, limit: 12, total: 0, totalPages: 0 });
  const [bootstrap, setBootstrap] = useState(null);

  const value = useMemo(
    () => ({
      movies,
      setMovies,
      pagination,
      setPagination,
      bootstrap,
      setBootstrap,
    }),
    [movies, pagination, bootstrap]
  );

  return <MovieContext.Provider value={value}>{children}</MovieContext.Provider>;
}

export function useMovies() {
  const ctx = useContext(MovieContext);
  if (!ctx) throw new Error('useMovies must be used within MovieProvider');
  return ctx;
}
