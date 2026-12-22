import test from 'node:test'
import assert from 'node:assert/strict'
import { calculateMovieSummary } from './summary.js'
import { HttpError, parseDateRange, parseMovieDraft } from './validation.js'

const validMovie = {
  title: 'Тестовый фильм',
  description: 'Описание фильма',
  type: 'movie',
  genre: 'genre-id',
  year: 2024,
  rating: 8.5,
  country: 'Молдова',
}

test('empty movie list', () => {
  assert.deepEqual(calculateMovieSummary([]), { total: 0, movies: 0, series: 0 })
})

test('counts movies and series', () => {
  assert.deepEqual(calculateMovieSummary([
    { type: 'movie' }, { type: 'series' }, { type: 'movie' },
  ]), { total: 3, movies: 2, series: 1 })
})

test('validates and normalizes movie draft', () => {
  assert.deepEqual(parseMovieDraft({ ...validMovie, title: '  Тестовый фильм  ' }), validMovie)
})

test('rejects unsupported movie type', () => {
  assert.throws(
    () => parseMovieDraft({ ...validMovie, type: 'book' }),
    (error: unknown) => error instanceof HttpError && error.status === 400,
  )
})

test('accepts valid inclusive date range', () => {
  assert.deepEqual(parseDateRange({ from: '2026-01-01', to: '2026-01-31' }), {
    from: '2026-01-01', to: '2026-01-31',
  })
})

test('rejects reversed date range', () => {
  assert.throws(
    () => parseDateRange({ from: '2026-02-01', to: '2026-01-01' }),
    (error: unknown) => error instanceof HttpError && error.status === 400,
  )
})
