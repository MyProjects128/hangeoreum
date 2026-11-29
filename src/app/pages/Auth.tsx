import { ArrowLeft, ArrowRight } from 'lucide-react'
import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { Link, useNavigate } from 'react-router'

import { TOTAL_LESSONS, TOTAL_WORDS } from '../../data/course'
import { useLearner } from '../../lib/store'
import { cn } from '../lib/cx'

export function Auth() {
  const { user, cloudConfigured, signIn, signUp } = useLearner()
  const navigate = useNavigate()
  const [mode, setMode] = useState<'signup' | 'signin'>('signup')
  const [username, setUsername] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (user) navigate('/', { replace: true })
  }, [user, navigate])

  async function submit(event: FormEvent) {
    event.preventDefault()
    setError(null)
    setBusy(true)
    const result =
      mode === 'signup' ? await signUp(email, password, username) : await signIn(email, password)
    setBusy(false)
    if (result.error) {
      setError(result.error)
      return
    }
    navigate('/', { replace: true })
  }

  return (
    <div className="grid min-h-screen lg:grid-cols-[1.05fr_1fr]">
      <aside className="relative hidden flex-col justify-between overflow-hidden border-r border-line bg-paper-deep/50 p-12 lg:flex">
        <Link to="/" className="flex items-baseline gap-3">
          <span className="font-kr text-[27px] font-bold leading-none">한걸음</span>
          <span className="text-[10px] uppercase tracking-[0.22em] text-faint">корейский с нуля</span>
        </Link>
        <div>
          <p className="font-kr text-[40px] leading-[1.35]">
            천 리 길도
            <br />
            한 걸음부터.
          </p>
          <p className="mt-4 max-w-[34ch] text-[13.5px] leading-relaxed text-muted">
            «Даже путь в тысячу ли начинается с одного шага». Не нужно вдохновения — достаточно десяти минут
            сегодня.
          </p>
        </div>
        <div className="flex items-center gap-8 text-[11.5px] text-faint">
          <span>{TOTAL_LESSONS} уроков</span>
          <span>{TOTAL_WORDS} слов</span>
          <span>A0 → B1</span>
        </div>
      </aside>

      <main className="flex flex-col px-5 py-8 sm:px-10">
        <div className="flex items-center justify-between">
          <Link to="/" className="inline-flex items-center gap-1.5 text-[12.5px] text-muted hover:text-ink">
            <ArrowLeft size={14} /> На главную
          </Link>
          <span className="font-kr text-[20px] font-bold lg:hidden">한걸음</span>
        </div>

        <div className="mx-auto flex w-full max-w-[380px] flex-1 flex-col justify-center py-10">
          <p className="eyebrow">{mode === 'signup' ? 'Новый аккаунт' : 'С возвращением'}</p>
          <h1 className="mt-3 text-[28px] font-medium leading-tight">
            {mode === 'signup' ? 'Сохраните прогресс' : 'Продолжить обучение'}
          </h1>
          <p className="mt-2 text-[13px] leading-relaxed text-muted">
            {mode === 'signup'
              ? 'Прогресс с этого устройства перейдёт в аккаунт. Дальше его можно открыть на любом устройстве.'
              : 'Введите почту и пароль, чтобы вернуться к своему курсу.'}
          </p>

          {!cloudConfigured ? (
            <p className="mt-6 rounded-xl border border-gold/30 bg-gold-soft px-4 py-3 text-[12px] leading-relaxed text-muted">
              Supabase ещё не подключён в этой сборке. Добавьте VITE_SUPABASE_URL и VITE_SUPABASE_ANON_KEY в
              .env — форма заработает.
            </p>
          ) : null}

          <div className="mt-6 grid grid-cols-2 gap-1 rounded-xl border border-line bg-paper/60 p-1">
            {(['signup', 'signin'] as const).map((item) => (
              <button
                key={item}
                type="button"
                onClick={() => {
                  setMode(item)
                  setError(null)
                }}
                className={cn(
                  'rounded-lg px-3 py-2 text-[12.5px] transition',
                  mode === item ? 'bg-surface text-ink shadow-[0_0_0_1px_var(--color-line)]' : 'text-muted hover:text-ink',
                )}
              >
                {item === 'signup' ? 'Регистрация' : 'Вход'}
              </button>
            ))}
          </div>

          <form onSubmit={submit} className="mt-5 space-y-3.5">
            {mode === 'signup' ? (
              <label className="block">
                <span className="mb-1.5 block text-[11.5px] text-muted">Имя в лиге</span>
                <input
                  className="input"
                  value={username}
                  onChange={(event) => setUsername(event.target.value)}
                  placeholder="например, anna_kr"
                  autoComplete="username"
                  required
                  minLength={3}
                  maxLength={20}
                />
              </label>
            ) : null}
            <label className="block">
              <span className="mb-1.5 block text-[11.5px] text-muted">Почта</span>
              <input
                className="input"
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="you@example.com"
                autoComplete="email"
                required
              />
            </label>
            <label className="block">
              <span className="mb-1.5 block text-[11.5px] text-muted">Пароль</span>
              <input
                className="input"
                type="password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder="не меньше 6 символов"
                autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
                required
                minLength={6}
              />
            </label>

            {error ? (
              <p className="rounded-xl border border-seal/25 bg-seal-soft px-3.5 py-2.5 text-[12px] leading-relaxed text-seal">
                {error}
              </p>
            ) : null}

            <button type="submit" disabled={busy || !cloudConfigured} className="btn btn-primary w-full">
              {busy ? 'Подождите…' : mode === 'signup' ? 'Создать аккаунт' : 'Войти'}
              <ArrowRight size={15} />
            </button>
          </form>

          <p className="mt-5 text-center text-[11.5px] leading-relaxed text-faint">
            Продолжая, вы соглашаетесь хранить учебный прогресс в Supabase. Пароль не виден никому, включая
            автора приложения.
          </p>
          <Link to="/" className="mt-4 text-center text-[12px] text-muted underline decoration-line-strong underline-offset-4 hover:text-ink">
            Продолжить без аккаунта
          </Link>
        </div>
      </main>
    </div>
  )
}
