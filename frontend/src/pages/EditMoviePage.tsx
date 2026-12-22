
import { Link, useNavigate, useParams } from 'react-router'
import { MovieForm } from '../components/MovieForm'
import type { Movie } from '../types/movie'

type EditMoviePageProps = {
  movies: Movie[]
  onUpdate: (
    id: string,
    movie: Omit<Movie, 'id'>,
  ) => Promise<void>
}

export function EditMoviePage({
  movies,
  onUpdate,
}: EditMoviePageProps) {
  const { id } = useParams()
  const navigate = useNavigate()

  const movie = movies.find((item) => item.id === id)

  if (!movie) {
    return (
      <section>
        <h1>Фильм или сериал не найден</h1>
        <Link to="/movies">Вернуться к каталогу</Link>
      </section>
    )
  }

  const currentMovie = movie

  async function handleSave(
    updatedFields: Omit<Movie, 'id'>,
  ) {
    await onUpdate(currentMovie.id, updatedFields)
    navigate(`/movies/${currentMovie.id}`)
  }

  return (
    <section>
      <h1>Редактирование фильма или сериала</h1>

      <MovieForm
        initialMovie={currentMovie}
        onSave={handleSave}
        onCancel={() => navigate(`/movies/${currentMovie.id}`)}
      />
    </section>
  )
}
