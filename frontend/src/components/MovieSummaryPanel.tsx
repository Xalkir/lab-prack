import { useState } from 'react'
import { getMovieSummary, type MovieSummary } from '../services/summary'

type Status = 'idle' | 'loading' | 'success' | 'error'

export function MovieSummaryPanel() {
  const [status, setStatus] = useState<Status>('idle')
  const [summary, setSummary] = useState<MovieSummary | null>(null)
  const [error, setError] = useState('')
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')

  async function handleCalculate() {
    setStatus('loading')
    setSummary(null)
    setError('')
    try {
      const result = await getMovieSummary(from, to)
      setSummary(result)
      setStatus('success')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Не удалось получить сводку.')
      setStatus('error')
    }
  }

  return (
    <section className="summary-panel" aria-labelledby="summary-title">
      <h2 id="summary-title">Сводка каталога</h2>
      <p>Сервер самостоятельно получает ваши записи из Supabase и рассчитывает показатели.</p>

      <div className="summary-period">
        <label htmlFor="summary-from">С даты:</label>
        <input id="summary-from" type="date" value={from} onChange={(event) => setFrom(event.target.value)} disabled={status === 'loading'} />
        <label htmlFor="summary-to">По дату:</label>
        <input id="summary-to" type="date" value={to} onChange={(event) => setTo(event.target.value)} disabled={status === 'loading'} />
        <button type="button" onClick={() => { setFrom(''); setTo(''); setStatus('idle'); setSummary(null); setError('') }} disabled={status === 'loading'}>За всё время</button>
      </div>

      <button type="button" onClick={handleCalculate} disabled={status === 'loading'}>
        {status === 'loading' ? 'Рассчитываем...' : 'Рассчитать сводку'}
      </button>

      {status === 'idle' && <p>Сводка ещё не рассчитана.</p>}
      {status === 'loading' && <p role="status">Получаем данные с сервера...</p>}
      {status === 'error' && <div><p role="alert">{error}</p><button type="button" onClick={handleCalculate}>Повторить расчёт</button></div>}
      {status === 'success' && summary && (
        <dl className="summary-results">
          <div><dt>Всего записей</dt><dd>{summary.total}</dd></div>
          <div><dt>Фильмов</dt><dd>{summary.movies}</dd></div>
          <div><dt>Сериалов</dt><dd>{summary.series}</dd></div>
        </dl>
      )}
    </section>
  )
}
