
import type { Movie } from '../types/movie'
import { supabase } from '../lib/supabase'

export type MovieFilters = {
  title: string
  genre: string
}

type GenreRow = {
  id: string
  name: string
}

type MovieRow = {
  id: string
  owner_id: string
  genre_id: string
  title: string
  description: string
  type: 'movie' | 'series'
  year: number
  rating: number
  country: string
  created_at: string
  genres: GenreRow | GenreRow[] | null
}

type MovieDraft = Omit<Movie, 'id'>

const apiBaseUrl = (import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:3000').replace(/\/+$/, '')

async function getAccessToken(): Promise<string> {
  const { data, error } = await supabase.auth.getSession()
  if (error || !data.session?.access_token) {
    throw new Error('Необходимо войти в аккаунт, чтобы добавить запись.')
  }
  return data.session.access_token
}

async function readApiError(response: Response): Promise<string> {
  const payload: unknown = await response.json().catch(() => null)
  if (typeof payload === 'object' && payload !== null && 'error' in payload) {
    const error = payload.error
    if (typeof error === 'object' && error !== null && 'message' in error && typeof error.message === 'string') return error.message
  }
  return `Ошибка API: ${response.status}`
}

const MOVIE_COLUMNS = `
  id,
  owner_id,
  genre_id,
  title,
  description,
  type,
  year,
  rating,
  country,
  created_at,
  genres:genres!media_entries_genre_id_fkey (
    id,
    name
  )
`

function fromRow(row: MovieRow): Movie {
  const genre = Array.isArray(row.genres)
    ? row.genres[0]
    : row.genres

  return {
    id: row.id,
    title: row.title,
    description: row.description,
    type: row.type,
    genre: row.genre_id,
    genreName: genre?.name ?? row.genre_id,
    year: row.year,
    rating: row.rating,
    country: row.country,
  }
}

function toWrite(movie: MovieDraft) {
  return {
    title: movie.title,
    description: movie.description,
    type: movie.type,
    genre_id: movie.genre,
    year: movie.year,
    rating: movie.rating,
    country: movie.country,
  }
}

function parseMovieRow(value: unknown): MovieRow {
  if (typeof value !== 'object' || value === null) {
    throw new Error('Получена некорректная запись фильма.')
  }

  const row = value as Record<string, unknown>

  if (
    typeof row.id !== 'string' ||
    typeof row.owner_id !== 'string' ||
    typeof row.genre_id !== 'string' ||
    typeof row.title !== 'string' ||
    typeof row.description !== 'string' ||
    (row.type !== 'movie' && row.type !== 'series') ||
    typeof row.year !== 'number' ||
    typeof row.rating !== 'number' ||
    typeof row.country !== 'string' ||
    typeof row.created_at !== 'string'
  ) {
    throw new Error(
      'Структура записи фильма не соответствует ожидаемой.',
    )
  }

  const genres = row.genres

  if (
    genres !== null &&
    !(
      typeof genres === 'object' &&
      (
        Array.isArray(genres)
          ? genres.every(
              (item) =>
                typeof item === 'object' &&
                item !== null &&
                typeof item.id === 'string' &&
                typeof item.name === 'string',
            )
          : 'id' in genres &&
            typeof genres.id === 'string' &&
            'name' in genres &&
            typeof genres.name === 'string'
      )
    )
  ) {
    throw new Error('Получены некорректные данные жанра.')
  }

  return row as unknown as MovieRow
}

export async function getMovies(
  filters: MovieFilters = { title: '', genre: '' },
): Promise<Movie[]> {
  let query = supabase
    .from('media_entries')
    .select(MOVIE_COLUMNS)
    .order('created_at', { ascending: false })

  const title = filters.title.trim()

  if (title) {
    query = query.ilike('title', `%${title}%`)
  }

  if (filters.genre) {
    query = query.eq('genre_id', filters.genre)
  }

  const { data, error } = await query

  if (error) {
    throw new Error(
      `Не удалось загрузить фильмы: ${error.message}`,
    )
  }

  return (data as unknown[]).map((row) =>
    fromRow(parseMovieRow(row)),
  )
}

export async function createMovie(
  movie: MovieDraft,
): Promise<Movie> {
  const token = await getAccessToken()
  let response: Response

  try {
    response = await fetch(`${apiBaseUrl}/api/movies`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(movie),
    })
  } catch {
    throw new Error('Не удалось подключиться к API. Проверьте, запущен ли backend.')
  }

  if (!response.ok) throw new Error(await readApiError(response))

  const payload: unknown = await response.json()
  if (typeof payload !== 'object' || payload === null || !('data' in payload)) {
    throw new Error('API вернул ответ в неизвестном формате.')
  }

  return fromRow(parseMovieRow(payload.data))
}

export async function updateMovie(
  id: string,
  movie: MovieDraft,
): Promise<void> {
  const { data, error } = await supabase
    .from('media_entries')
    .update(toWrite(movie))
    .eq('id', id)
    .select('id')
    .maybeSingle()

  if (error) {
    throw new Error(
      `Не удалось изменить фильм: ${error.message}`,
    )
  }

  if (!data) {
    throw new Error(
      'Запись не найдена или у вас нет прав на её изменение.',
    )
  }
}

export async function deleteMovie(id: string): Promise<void> {
  const { data, error } = await supabase
    .from('media_entries')
    .delete()
    .eq('id', id)
    .select('id')
    .maybeSingle()

  if (error) {
    throw new Error(
      `Не удалось удалить фильм: ${error.message}`,
    )
  }

  if (!data) {
    throw new Error(
      'Запись не найдена или у вас нет прав на её удаление.',
    )
  }
}
