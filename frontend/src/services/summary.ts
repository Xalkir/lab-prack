import { supabase } from '../lib/supabase'

export type MovieSummary = {
  total: number
  movies: number
  series: number
}

const apiBaseUrl = (
  import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:3000'
).replace(/\/+$/, '')

function isMovieSummary(value: unknown): value is MovieSummary {
  if (typeof value !== 'object' || value === null) return false
  const summary = value as Record<string, unknown>
  return (
    Number.isInteger(summary.total) &&
    Number.isInteger(summary.movies) &&
    Number.isInteger(summary.series) &&
    typeof summary.total === 'number' &&
    typeof summary.movies === 'number' &&
    typeof summary.series === 'number' &&
    summary.total >= 0 && summary.movies >= 0 && summary.series >= 0 &&
    summary.total === summary.movies + summary.series
  )
}

export async function getMovieSummary(
  from = '',
  to = '',
): Promise<MovieSummary> {
  const { data: sessionData, error: sessionError } = await supabase.auth.getSession()
  const token = sessionData.session?.access_token
  if (sessionError || !token) {
    throw new Error('Необходимо войти в аккаунт, чтобы получить сводку.')
  }

  const params = new URLSearchParams()
  if (from || to) {
    if (!from || !to) throw new Error('Укажите обе даты периода.')
    if (from > to) throw new Error('Начальная дата не может быть позже конечной.')
    params.set('from', from)
    params.set('to', to)
  }

  let response: Response
  try {
    response = await fetch(`${apiBaseUrl}/api/summary${params.size ? `?${params}` : ''}`, {
      method: 'GET',
      headers: { Authorization: `Bearer ${token}` },
    })
  } catch {
    throw new Error('Не удалось подключиться к API. Проверьте, запущен ли backend.')
  }

  const payload: unknown = await response.json().catch(() => null)
  if (!response.ok) {
    let message = `Ошибка API: ${response.status}`
    if (typeof payload === 'object' && payload !== null && 'error' in payload) {
      const error = payload.error
      if (typeof error === 'object' && error !== null && 'message' in error && typeof error.message === 'string') {
        message = error.message
      }
    }
    throw new Error(message)
  }

  if (typeof payload !== 'object' || payload === null || !('data' in payload) || !isMovieSummary(payload.data)) {
    throw new Error('API вернул ответ в неизвестном формате.')
  }
  return payload.data
}
