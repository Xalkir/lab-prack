
import { useState, type FormEvent } from 'react'
import { Link } from 'react-router'
import { MovieCard } from '../components/MovieCard'
import { useTags } from '../hooks/useTags'
import type { Movie } from '../types/movie'
import type { MovieFilters } from '../services/movies'

import { MovieSummaryPanel } from '../components/MovieSummaryPanel'

type MoviesPageProps = {
  movies: Movie[]
  loading: boolean
  error: string
  filters: MovieFilters
  onApplyFilters: (filters: MovieFilters) => void
  onResetFilters: () => void
  onRetry: () => void
}

export function MoviesPage({
  movies,
  loading,
  error,
  filters,
  onApplyFilters,
  onResetFilters,
  onRetry,
}: MoviesPageProps) {
  const { load } = useTags()

  const tags = load.status === 'success' ? load.data : []

  const [titleDraft, setTitleDraft] = useState(filters.title)
  const [genreDraft, setGenreDraft] = useState(filters.genre)

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    onApplyFilters({
      title: titleDraft.trim(),
      genre: genreDraft,
    })
  }

  function handleReset() {
    setTitleDraft('')
    setGenreDraft('')
    onResetFilters()
  }

  return (
    <section>
      <h1>Каталог фильмов и сериалов</h1>

      <p>
        Здесь представлены ваши фильмы и сериалы,
        сохранённые в базе данных.
      </p>

      <MovieSummaryPanel />

      <Link to="/movies/new" className="add-button">
        Добавить фильм или сериал
      </Link>

      <form className="movie-filter" onSubmit={handleSubmit}>
        <label htmlFor="search-title">
          Поиск по названию:
        </label>

        <input
          id="search-title"
          type="search"
          value={titleDraft}
          onChange={(event) => setTitleDraft(event.target.value)}
          placeholder="Введите название"
        />

        <label htmlFor="search-genre">
          Жанр:
        </label>

        <select
          id="search-genre"
          value={genreDraft}
          onChange={(event) => setGenreDraft(event.target.value)}
          disabled={load.status !== 'success'}
        >
          <option value="">Все жанры</option>

          {tags.map((tag) => (
            <option key={tag.id} value={tag.id}>
              {tag.name}
            </option>
          ))}
        </select>

        <button type="submit" disabled={loading}>
          Применить фильтры
        </button>

        <button
          type="button"
          onClick={handleReset}
          disabled={loading}
        >
          Сбросить
        </button>
      </form>

      {load.status === 'loading' && (
        <p role="status">Загружаем список жанров...</p>
      )}

      {load.status === 'error' && (
        <p role="alert">{load.message}</p>
      )}

      {loading && (
        <p role="status">Загружаем фильмы...</p>
      )}

      {error && (
        <div>
          <p role="alert">{error}</p>

          <button type="button" onClick={onRetry}>
            Повторить загрузку
          </button>
        </div>
      )}

      {!loading && !error && (
        <>
          {movies.length === 0 ? (
            filters.title || filters.genre ? (
              <p>
                По заданным параметрам ничего не найдено.
              </p>
            ) : (
              <p>
                Фильмов и сериалов пока нет.
                Добавьте первую запись!
              </p>
            )
          ) : (
            <div className="movie-list">
              {movies.map((movie) => (
                <MovieCard key={movie.id} movie={movie} />
              ))}
            </div>
          )}
        </>
      )}
    </section>
  )
}
