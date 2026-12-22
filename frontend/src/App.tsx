
import { useCallback, useEffect, useState } from 'react'
import { Navigate, Route, Routes } from 'react-router'
import { AppLayout } from './app/AppLayout'
import { MoviesPage } from './pages/MoviesPage'
import { MovieDetailsPage } from './pages/MovieDetailsPage'
import { NewMoviePage } from './pages/NewMoviePage'
import { NotFoundPage } from './pages/NotFoundPage'
import { EditMoviePage } from './pages/EditMoviePage'
import { AuthPage } from './pages/AuthPage'
import { RequireAuth } from './components/RequireAuth'
import { useAuth } from './hooks/useAuth'
import type { Movie } from './types/movie'
import {
  getMovies,
  createMovie as createMovieInDatabase,
  updateMovie as updateMovieInDatabase,
  deleteMovie as deleteMovieInDatabase,
  type MovieFilters,
} from './services/movies'
import { supabase } from './lib/supabase'

function App() {
  const auth = useAuth()

  const [movies, setMovies] = useState<Movie[]>([])
  const [loading, setLoading] = useState(false)
  const [loadError, setLoadError] = useState('')
  const [retry, setRetry] = useState(0)

  const [filters, setFilters] = useState<MovieFilters>({
    title: '',
    genre: '',
  })

  const userId =
    auth.status === 'authenticated'
      ? auth.session.user.id
      : null

  const loadUserMovies = useCallback(async () => {
    if (!userId) return

    setLoading(true)
    setLoadError('')

    try {
      const data = await getMovies(filters)
      setMovies(data)
    } catch (error) {
      setLoadError(
        error instanceof Error
          ? error.message
          : 'Не удалось загрузить фильмы.',
      )
    } finally {
      setLoading(false)
    }
  }, [userId, filters])

  useEffect(() => {
    let active = true

    setMovies([])
    setLoadError('')

    if (!userId) {
      setLoading(false)
      return
    }

    setLoading(true)

    getMovies(filters)
      .then((data) => {
        if (active) {
          setMovies(data)
          setLoadError('')
        }
      })
      .catch((error: unknown) => {
        if (active) {
          setLoadError(
            error instanceof Error
              ? error.message
              : 'Не удалось загрузить фильмы.',
          )
        }
      })
      .finally(() => {
        if (active) {
          setLoading(false)
        }
      })

    return () => {
      active = false
    }
  }, [userId, retry, filters])

  function applyFilters(nextFilters: MovieFilters) {
    setFilters(nextFilters)
  }

  function resetFilters() {
    setFilters({
      title: '',
      genre: '',
    })
  }

  async function createMovie(
    movie: Omit<Movie, 'id'>,
  ): Promise<string> {
    const created = await createMovieInDatabase(movie)

    await loadUserMovies()

    return created.id
  }

  async function updateMovie(
    id: string,
    movie: Omit<Movie, 'id'>,
  ): Promise<void> {
    await updateMovieInDatabase(id, movie)
    await loadUserMovies()
  }

  async function deleteMovie(id: string): Promise<void> {
    await deleteMovieInDatabase(id)
    await loadUserMovies()
  }

  async function handleSignOut() {
    const { error } = await supabase.auth.signOut({
      scope: 'local',
    })

    if (error) {
      throw error
    }
  }

  return (
    <Routes>
      <Route
        path="/auth"
        element={
          auth.status === 'checking' ? (
            <p role="status">Проверяем сессию...</p>
          ) : auth.status === 'authenticated' ? (
            <Navigate to="/movies" replace />
          ) : (
            <AuthPage />
          )
        }
      />

      <Route element={<RequireAuth auth={auth} />}>
        <Route
          element={
            <AppLayout
              email={
                auth.status === 'authenticated'
                  ? auth.session.user.email ?? ''
                  : ''
              }
              onSignOut={handleSignOut}
            />
          }
        >
          <Route
            path="/"
            element={<Navigate to="/movies" replace />}
          />

          <Route
            path="/movies"
            element={
              <MoviesPage
                movies={movies}
                loading={loading}
                error={loadError}
                filters={filters}
                onApplyFilters={applyFilters}
                onResetFilters={resetFilters}
                onRetry={() => setRetry((value) => value + 1)}
              />
            }
          />

          <Route
            path="/movies/new"
            element={<NewMoviePage onCreate={createMovie} />}
          />

          <Route
            path="/movies/:id/edit"
            element={
              <EditMoviePage
                movies={movies}
                onUpdate={updateMovie}
              />
            }
          />

          <Route
            path="/movies/:id"
            element={
              <MovieDetailsPage
                movies={movies}
                onDelete={deleteMovie}
              />
            }
          />

          <Route
            path="*"
            element={<NotFoundPage />}
          />
        </Route>
      </Route>
    </Routes>
  )
}

export default App
