import { useState } from 'react'
import { Link, NavLink, Outlet, useNavigate } from 'react-router'

type AppLayoutProps = {
  email: string
  onSignOut: () => Promise<void>
}

export function AppLayout({
  email,
  onSignOut,
}: AppLayoutProps) {
  const navigate = useNavigate()
  const [pending, setPending] = useState(false)
  const [error, setError] = useState('')

  async function handleSignOut() {
    setPending(true)
    setError('')

    try {
      await onSignOut()
      navigate('/auth', { replace: true })
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Не удалось выйти из аккаунта.',
      )
    } finally {
      setPending(false)
    }
  }

  return (
    <div className="app">
      <header className="app-header">
        <Link to="/movies" className="app-title">
          Каталог фильмов и сериалов
        </Link>

        <nav aria-label="Основная навигация">
          <NavLink to="/movies" end>
            Каталог
          </NavLink>

          <NavLink to="/movies/new">
            Добавить
          </NavLink>
        </nav>

        <div className="account-info">
          <span>{email}</span>

          <button
            type="button"
            onClick={handleSignOut}
            disabled={pending}
          >
            {pending ? 'Выход...' : 'Выйти'}
          </button>
        </div>
      </header>

      <main>
        {error && <p role="alert">{error}</p>}
        <Outlet />
      </main>
    </div>
  )
}
