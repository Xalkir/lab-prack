
import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import type { Movie } from '../types/movie'
import { useTags } from '../hooks/useTags'

type MovieDetailsPageProps = {
  movies: Movie[]
  onDelete: (id: string) => Promise<void>
}

export function MovieDetailsPage({
  movies,
  onDelete,
}: MovieDetailsPageProps) {
  const { id } = useParams()
  const navigate = useNavigate()
  const { load } = useTags()

  const [pending, setPending] = useState(false)
  const [error, setError] = useState('')

  const movie = movies.find((item) => item.id === id)

  if (!movie) {
    return (
      <section>
        <h1>Фильм или сериал не найден</h1>
        <p>Записи с таким идентификатором не существует.</p>
        <Link to="/movies">К каталогу</Link>
      </section>
    )
  }

  const currentMovie = movie

  const genreName =
    load.status === 'success'
      ? load.data.find((tag) => tag.id === currentMovie.genre)?.name ??
        currentMovie.genre
      : currentMovie.genre

  async function handleDelete() {
    const confirmed = window.confirm(
      `Удалить «${currentMovie.title}»? Это действие нельзя отменить.`,
    )

    if (!confirmed) return

    setPending(true)
    setError('')

    try {
      await onDelete(currentMovie.id)
      navigate('/movies')
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Не удалось удалить запись.',
      )
    } finally {
      setPending(false)
    }
  }

  return (
    <section>
      <h1>{currentMovie.title}</h1>

      <p>
        <strong>Описание:</strong> {currentMovie.description}
      </p>

      <p>
        <strong>Тип:</strong>{' '}
        {currentMovie.type === 'movie' ? 'Фильм' : 'Сериал'}
      </p>

      <p>
        <strong>Жанр:</strong> {genreName}
      </p>

      <p>
        <strong>Год выпуска:</strong> {currentMovie.year}
      </p>

      <p>
        <strong>Рейтинг:</strong> {currentMovie.rating}
      </p>

      <p>
        <strong>Страна:</strong> {currentMovie.country}
      </p>

      {error && <p role="alert">{error}</p>}

      <div className="movie-actions">
        <Link to={`/movies/${currentMovie.id}/edit`}>
          Редактировать
        </Link>

        <button
          type="button"
          onClick={handleDelete}
          disabled={pending}
        >
          {pending ? 'Удаление...' : 'Удалить'}
        </button>

        <Link to="/movies">
          ← Вернуться к каталогу
        </Link>
      </div>
    </section>
  )
}
