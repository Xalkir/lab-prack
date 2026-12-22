
import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router'
import { supabase } from '../lib/supabase'

type AuthMode = 'login' | 'register'

export function AuthPage() {
  const navigate = useNavigate()

  const [mode, setMode] = useState<AuthMode>('login')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [pending, setPending] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    setError('')
    setMessage('')
    setPending(true)

    try {
      if (mode === 'register') {
        const { data, error } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: {
            emailRedirectTo: window.location.origin,
          },
        })

        if (error) {
          throw error
        }

        if (data.session) {
          navigate('/movies', { replace: true })
        } else {
          setMessage(
            'Регистрация выполнена. Проверьте почту и подтвердите адрес электронной почты.',
          )
        }
      } else {
        const { error } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        })

        if (error) {
          throw error
        }

        navigate('/movies', { replace: true })
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Произошла неизвестная ошибка.',
      )
    } finally {
      setPending(false)
    }
  }

  function changeMode(nextMode: AuthMode) {
    setMode(nextMode)
    setError('')
    setMessage('')
    setPassword('')
  }

  return (
    <section className="auth-page">
      <h1>
        {mode === 'login' ? 'Вход в аккаунт' : 'Регистрация'}
      </h1>

      <div className="auth-switch">
        <button
          type="button"
          disabled={pending || mode === 'login'}
          onClick={() => changeMode('login')}
        >
          Вход
        </button>

        <button
          type="button"
          disabled={pending || mode === 'register'}
          onClick={() => changeMode('register')}
        >
          Регистрация
        </button>
      </div>

      <form onSubmit={handleSubmit} className="auth-form">
        <label htmlFor="auth-email">Электронная почта</label>

        <input
          id="auth-email"
          type="email"
          autoComplete="email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          required
          disabled={pending}
        />

        <label htmlFor="auth-password">Пароль</label>

        <input
          id="auth-password"
          type="password"
          autoComplete={
            mode === 'login' ? 'current-password' : 'new-password'
          }
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          required
          disabled={pending}
        />

        {error && (
          <p role="alert" className="auth-error">
            {error}
          </p>
        )}

        {message && (
          <p role="status" className="auth-message">
            {message}
          </p>
        )}

        <button type="submit" disabled={pending}>
          {pending
            ? 'Подождите...'
            : mode === 'login'
              ? 'Войти'
              : 'Зарегистрироваться'}
        </button>
      </form>
    </section>
  )
}
