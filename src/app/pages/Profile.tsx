import { LogOut, RotateCcw } from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate } from 'react-router'

import { countStreak, levelForXp, todayKey } from '../../lib/format'
import { GOALS, useLearner } from '../../lib/store'
import { pageHint } from '../../shared/hints'
import { cn } from '../lib/cx'
import { Hint, Progress } from '../components/ui'

const CLOUD_LABEL: Record<string, string> = {
  off: 'выключена',
  idle: 'готова',
  syncing: 'сохраняем…',
  synced: 'сохранено',
  error: 'ошибка синхронизации',
}

export function Profile() {
  const { user, username, state, setGoal, reset, signOut, cloud, cloudConfigured } = useLearner()
  const navigate = useNavigate()
  const [working, setWorking] = useState(false)
  const level = levelForXp(state.xp)

  async function handleReset() {
    if (!window.confirm('Сбросить весь прогресс? Уроки, слова и серия обнулятся.')) return
    setWorking(true)
    await reset()
    setWorking(false)
  }

  async function handleSignOut() {
    if (!window.confirm('Выйти из аккаунта? Локальная копия прогресса будет очищена — она уже сохранена в облаке.')) return
    setWorking(true)
    await signOut()
    setWorking(false)
    navigate('/')
  }

  return (
    <div className="mx-auto max-w-3xl">
      <p className="eyebrow">Профиль</p>
      <h1 className="mt-3 text-[32px] font-medium sm:text-[36px]">{username ? `@${username}` : 'Гость'}</h1>
      <p className="mt-2 text-[13.5px] text-muted">
        {user ? user.email : 'Прогресс хранится только на этом устройстве.'}
      </p>
      <Hint className="mt-3">{pageHint('profile')}</Hint>

      <div className="mt-8 grid gap-5 md:grid-cols-2">
        <section className="panel p-6">
          <p className="eyebrow">Аккаунт</p>
          {user ? (
            <>
              <div className="mt-4 flex items-center justify-between gap-3">
                <div>
                  <p className="text-[14px] font-medium">@{username || 'learner'}</p>
                  <p className="mt-0.5 text-[12px] text-muted">{user.email}</p>
                </div>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-pine/25 bg-pine-soft px-2.5 py-1 text-[10.5px] text-pine">
                  <span className="h-1.5 w-1.5 rounded-full bg-pine" /> облако
                </span>
              </div>
              <div className="mt-5 space-y-2 border-t border-line pt-4 text-[12px] text-muted">
                <p className="flex justify-between">
                  <span>Синхронизация</span>
                  <span className="text-ink">{CLOUD_LABEL[cloud]}</span>
                </p>
                <p className="flex justify-between">
                  <span>Лига недели</span>
                  <Link to="/leagues" className="text-seal underline decoration-seal/30 underline-offset-4">
                    открыть
                  </Link>
                </p>
              </div>
              <button
                type="button"
                onClick={handleSignOut}
                disabled={working}
                className="btn btn-outline btn-sm mt-5 w-full"
              >
                <LogOut size={14} /> Выйти
              </button>
            </>
          ) : (
            <>
              <p className="mt-3 text-[13px] leading-relaxed text-muted">
                {cloudConfigured
                  ? 'Создай аккаунт — прогресс сохранится в облаке, откроется лига недели, и можно будет продолжить с другого устройства.'
                  : 'Синхронизация пока не подключена. Добавь ключи Supabase в .env, чтобы включить аккаунты.'}
              </p>
              <Link to="/auth" className="btn btn-seal mt-5 w-full">
                Войти или создать аккаунт
              </Link>
              <p className="mt-3 text-[11px] leading-relaxed text-faint">
                Текущий прогресс на этом устройстве перенесётся в аккаунт.
              </p>
            </>
          )}
        </section>

        <section className="panel p-6">
          <p className="eyebrow">Дневная цель</p>
          <p className="mt-3 text-[13px] leading-relaxed text-muted">
            Сколько XP хотите набирать в день? Один урок даёт 10–16 XP, повторение — по 2 XP за слово.
          </p>
          <div className="mt-4 grid grid-cols-4 gap-2">
            {GOALS.map((goal) => (
              <button
                key={goal}
                type="button"
                onClick={() => setGoal(goal)}
                className={cn(
                  'rounded-xl border px-2 py-2.5 text-[13px] tabular-nums transition',
                  state.goal === goal
                    ? 'border-ink bg-ink text-paper'
                    : 'border-line bg-surface text-muted hover:border-line-strong',
                )}
              >
                {goal}
              </button>
            ))}
          </div>
          <div className="mt-5 border-t border-line pt-4">
            <div className="flex items-baseline justify-between text-[12px] text-muted">
              <span>Сегодня</span>
              <span className="tabular-nums">
                {state.days[todayKey()]?.xp ?? 0} / {state.goal} XP
              </span>
            </div>
            <Progress value={state.days[todayKey()]?.xp ?? 0} max={state.goal} className="mt-2 h-1.5" />
          </div>
        </section>
      </div>

      <div className="mt-5 grid gap-5 md:grid-cols-2">
        <section className="panel p-6">
          <p className="eyebrow">Метод</p>
          <ul className="mt-4 space-y-3.5 text-[13px] leading-relaxed text-muted">
            <li className="flex gap-3">
              <span className="font-kr text-[11px] text-faint">01</span>
              Десять минут каждый день полезнее, чем час раз в неделю.
            </li>
            <li className="flex gap-3">
              <span className="font-kr text-[11px] text-faint">02</span>
              Проговаривайте вслух — даже шёпотом. Речь запоминается телом.
            </li>
            <li className="flex gap-3">
              <span className="font-kr text-[11px] text-faint">03</span>
              Не пропускай повторение: интервалы подбираются под тебя.
            </li>
            <li className="flex gap-3">
              <span className="font-kr text-[11px] text-faint">04</span>
              Диалоги — не декорация. Прочитайте их вслух за обоих героев.
            </li>
          </ul>
        </section>

        <section className="panel p-6">
          <p className="eyebrow">Итог</p>
          <div className="mt-4 grid grid-cols-2 gap-4">
            <div>
              <p className="text-[26px] font-medium tabular-nums leading-none">{state.xp}</p>
              <p className="mt-1 text-[10.5px] text-faint">XP всего</p>
            </div>
            <div>
              <p className="text-[26px] font-medium tabular-nums leading-none">{level.level}</p>
              <p className="mt-1 text-[10.5px] text-faint">уровень</p>
            </div>
            <div>
              <p className="text-[26px] font-medium tabular-nums leading-none">{countStreak(state.days)}</p>
              <p className="mt-1 text-[10.5px] text-faint">дней подряд</p>
            </div>
            <div>
              <p className="text-[26px] font-medium tabular-nums leading-none">{Object.keys(state.words).length}</p>
              <p className="mt-1 text-[10.5px] text-faint">слов в работе</p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleReset}
            disabled={working}
            className="mt-6 inline-flex items-center gap-1.5 text-[11.5px] text-faint underline decoration-line-strong underline-offset-4 hover:text-seal"
          >
            <RotateCcw size={12} /> Начать заново
          </button>
        </section>
      </div>

      <p className="mt-8 text-center text-[11px] leading-relaxed text-faint">
        한걸음 · сделано для ежедневной практики. Данные аккаунта защищены правилами доступа Supabase.
      </p>
    </div>
  )
}
