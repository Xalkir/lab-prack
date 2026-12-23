import 'dotenv/config'
import express, { type ErrorRequestHandler, type Request, type Response, type NextFunction } from 'express'
import cors from 'cors'
import { calculateMovieSummary, type SummaryMovie } from './summary.js'
import { HttpError, parseDateRange, parseMovieDraft } from './validation.js'

const app = express()
const rawPort = process.env.PORT ?? '3000'
const port = Number(rawPort)
if (!Number.isInteger(port) || port < 1 || port > 65535) {
  throw new Error('PORT must be a valid positive port number.')
}
const host = process.env.HOST ?? '0.0.0.0'
const frontendOrigin = process.env.FRONTEND_ORIGIN ?? 'http://localhost:5173'
const supabaseUrl = process.env.SUPABASE_URL?.replace(/\/+$/, '')
const supabaseKey = process.env.SUPABASE_PUBLISHABLE_KEY

if (!supabaseUrl || !supabaseKey) {
  throw new Error('В backend/.env необходимо задать SUPABASE_URL и SUPABASE_PUBLISHABLE_KEY.')
}

app.use(cors({
  origin: frontendOrigin,
  methods: ['GET', 'POST', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
}))
app.use(express.json({ limit: '100kb' }))

app.get('/api/health', (_request, response) => {
  response.status(200).json({ status: 'ok' })
})

type AuthContext = { token: string; userId: string }

async function requireUser(request: Request, response: Response, next: NextFunction) {
  try {
    const authorization = request.header('authorization')
    const match = authorization?.match(/^Bearer\s+(.+)$/i)
    if (!match) throw new HttpError(401, 'UNAUTHORIZED', 'Для выполнения запроса необходимо войти в аккаунт.')

    const token = match[1]
    const authResponse = await fetch(`${supabaseUrl}/auth/v1/user`, {
      headers: { apikey: supabaseKey!, Authorization: `Bearer ${token}` },
    })
    if (!authResponse.ok) {
      throw new HttpError(401, 'UNAUTHORIZED', 'Сессия недействительна или истекла. Войдите снова.')
    }
    const user: unknown = await authResponse.json()
    if (typeof user !== 'object' || user === null || !('id' in user) || typeof user.id !== 'string') {
      throw new HttpError(401, 'UNAUTHORIZED', 'Не удалось подтвердить пользователя.')
    }

    response.locals.auth = { token, userId: user.id } satisfies AuthContext
    next()
  } catch (error) {
    next(error)
  }
}

function getAuth(response: Response): AuthContext {
  return response.locals.auth as AuthContext
}

async function supabaseRequest(path: string, token: string, init: RequestInit = {}): Promise<globalThis.Response> {
  return fetch(`${supabaseUrl}/rest/v1/${path}`, {
    ...init,
    headers: {
      apikey: supabaseKey!,
      Authorization: `Bearer ${token}`,
      ...(init.body ? { 'Content-Type': 'application/json' } : {}),
      ...init.headers,
    },
  })
}

async function readSupabaseError(response: globalThis.Response): Promise<HttpError | Error> {
  const payload: unknown = await response.json().catch(() => null)
  const record = typeof payload === 'object' && payload !== null ? payload as Record<string, unknown> : {}
  const code = typeof record.code === 'string' ? record.code : ''
  if (code === '23503') return new HttpError(400, 'INVALID_REFERENCE', 'Выбранный жанр не найден.')
  if (code === '23505') return new HttpError(409, 'CONFLICT', 'Такая запись уже существует.')
  if (code === '23514' || code === '22P02' || response.status === 400) {
    return new HttpError(400, 'VALIDATION_ERROR', 'Данные не прошли проверку базы данных.')
  }
  if (response.status === 401 || response.status === 403) {
    return new HttpError(403, 'FORBIDDEN', 'Операция запрещена политиками доступа базы данных.')
  }
  return new Error(`Ошибка Supabase (${response.status}): ${typeof record.message === 'string' ? record.message : 'не удалось выполнить запрос'}`)
}

app.post('/api/movies', requireUser, async (request, response, next) => {
  try {
    const draft = parseMovieDraft(request.body)
    const { token, userId } = getAuth(response)
    const select = 'id,owner_id,genre_id,title,description,type,year,rating,country,created_at,genres:genres!media_entries_genre_id_fkey(id,name)'
    const result = await supabaseRequest(`media_entries?select=${encodeURIComponent(select)}`, token, {
      method: 'POST',
      headers: { Prefer: 'return=representation' },
      body: JSON.stringify({
        owner_id: userId,
        title: draft.title,
        description: draft.description,
        type: draft.type,
        genre_id: draft.genre,
        year: draft.year,
        rating: draft.rating,
        country: draft.country,
      }),
    })
    if (!result.ok) throw await readSupabaseError(result)
    const rows: unknown = await result.json()
    if (!Array.isArray(rows) || rows.length !== 1) throw new Error('Supabase вернул неожиданный результат создания записи.')
    response.status(201).json({ data: rows[0] })
  } catch (error) {
    next(error)
  }
})

app.get('/api/summary', requireUser, async (request, response, next) => {
  try {
    const range = parseDateRange(request.query as Record<string, unknown>)
    const { token } = getAuth(response)
    const pageSize = 500
    const items: SummaryMovie[] = []

    for (let offset = 0; ; offset += pageSize) {
      const params = new URLSearchParams({ select: 'type,created_at', order: 'created_at.asc' })
      if (range) {
        const dayAfterTo = new Date(Date.parse(`${range.to}T00:00:00.000Z`) + 86400000).toISOString()
        params.set('and', `(created_at.gte.${range.from}T00:00:00.000Z,created_at.lt.${dayAfterTo})`)
      }
      const result = await supabaseRequest(`media_entries?${params.toString()}`, token, {
        headers: { Range: `${offset}-${offset + pageSize - 1}`, 'Range-Unit': 'items' },
      })
      if (!result.ok) throw await readSupabaseError(result)
      const rows: unknown = await result.json()
      if (!Array.isArray(rows)) throw new Error('Supabase вернул некорректный список записей.')
      items.push(...(rows as SummaryMovie[]))
      if (rows.length < pageSize) break
    }

    response.status(200).json({ data: calculateMovieSummary(items) })
  } catch (error) {
    next(error)
  }
})

app.use((_request, response) => {
  response.status(404).json({ error: { code: 'NOT_FOUND', message: 'Маршрут не найден.' } })
})

const errorHandler: ErrorRequestHandler = (error: unknown, _request, response, _next) => {
  if (error instanceof HttpError) {
    response.status(error.status).json({ error: { code: error.code, message: error.message } })
    return
  }
  if (typeof error === 'object' && error !== null && 'type' in error && error.type === 'entity.parse.failed') {
    response.status(400).json({ error: { code: 'INVALID_JSON', message: 'Тело запроса содержит некорректный JSON.' } })
    return
  }
  if (typeof error === 'object' && error !== null && 'type' in error && error.type === 'entity.too.large') {
    response.status(413).json({ error: { code: 'PAYLOAD_TOO_LARGE', message: 'Размер JSON превышает допустимые 100 KB.' } })
    return
  }
  console.error(error)
  response.status(500).json({ error: { code: 'INTERNAL_ERROR', message: 'Внутренняя ошибка сервера.' } })
}
app.use(errorHandler)

app.listen(port, host, () => console.log(`API is listening on ${host}:${port}`))
