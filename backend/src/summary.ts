export type SummaryMovie = { type: 'movie' | 'series' }

export type MovieSummary = {
  total: number
  movies: number
  series: number
}

export function calculateMovieSummary(items: SummaryMovie[]): MovieSummary {
  return {
    total: items.length,
    movies: items.filter((item) => item.type === 'movie').length,
    series: items.filter((item) => item.type === 'series').length,
  }
}
