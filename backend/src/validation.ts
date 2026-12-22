export class HttpError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string,
  ) {
    super(message)
    this.name = 'HttpError'
  }
}

export type MovieDraft = {
  title: string
  description: string
  type: 'movie' | 'series'
  genre: string
  year: number
  rating: number
  country: string
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

export function parseMovieDraft(value: unknown): MovieDraft {
  if (!isObject(value)) {
    throw new HttpError(400, 'VALIDATION_ERROR', 'Ожидается JSON-объект с данными фильма.')
  }

  const { title, description, type, genre, year, rating, country } = value
  const currentYear = new Date().getFullYear()

  if (typeof title !== 'string' || title.trim().length < 2 || title.trim().length > 100) {
    throw new HttpError(400, 'VALIDATION_ERROR', 'Название должно содержать от 2 до 100 символов.')
  }
  if (typeof description !== 'string' || !description.trim() || description.length > 10000) {
    throw new HttpError(400, 'VALIDATION_ERROR', 'Укажите описание длиной не более 10000 символов.')
  }
  if (type !== 'movie' && type !== 'series') {
    throw new HttpError(400, 'VALIDATION_ERROR', 'Тип должен быть movie или series.')
  }
  if (typeof genre !== 'string' || !genre.trim()) {
    throw new HttpError(400, 'VALIDATION_ERROR', 'Необходимо указать жанр.')
  }
  if (typeof year !== 'number' || !Number.isInteger(year) || year < 1888 || year > currentYear) {
    throw new HttpError(400, 'VALIDATION_ERROR', 'Укажите корректный год выпуска.')
  }
  if (typeof rating !== 'number' || !Number.isFinite(rating) || rating < 0 || rating > 10) {
    throw new HttpError(400, 'VALIDATION_ERROR', 'Рейтинг должен быть числом от 0 до 10.')
  }
  if (typeof country !== 'string' || !country.trim() || country.length > 100) {
    throw new HttpError(400, 'VALIDATION_ERROR', 'Укажите страну длиной не более 100 символов.')
  }

  return {
    title: title.trim(),
    description: description.trim(),
    type,
    genre: genre.trim(),
    year,
    rating,
    country: country.trim(),
  }
}

export type DateRange = { from: string; to: string }

function isCalendarDate(value: unknown): value is string {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  const date = new Date(`${value}T00:00:00.000Z`)
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value
}

export function parseDateRange(query: Record<string, unknown>): DateRange | null {
  const from = query.from
  const to = query.to
  if (from === undefined && to === undefined) return null
  if (!isCalendarDate(from) || !isCalendarDate(to)) {
    throw new HttpError(400, 'VALIDATION_ERROR', 'Параметры from и to должны быть датами в формате YYYY-MM-DD и передаваться вместе.')
  }
  if (from > to) {
    throw new HttpError(400, 'VALIDATION_ERROR', 'Дата from не может быть позже даты to.')
  }
  const days = (Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / 86400000
  if (days > 3660) {
    throw new HttpError(400, 'VALIDATION_ERROR', 'Период не должен превышать 10 лет.')
  }
  return { from, to }
}
