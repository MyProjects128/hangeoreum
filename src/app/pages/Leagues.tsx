import { ArrowRight, Info } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link } from 'react-router'

import { formatLongDate, weekKey, weeklyXp } from '../../lib/format'
import { useLearner } from '../../lib/store'
import { supabase } from '../../lib/supabase'
import { EmptyState, Progress, Spinner } from '../components/ui'

interface Row {
  username: string
  user_id: string
  xp: number
}

export function Leagues() {
  const { user, state, cloudConfigured } = useLearner()
  const [rows, setRows] = useState<Row[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const week = weekKey()
  const start = new Date(`${week}T12:00:00`)
  const end = new Date(start)
  end.setDate(start.getDate() + 6)
  const range = `${formatLongDate(start)} — ${formatLongDate(end)}`
  const mine = weeklyXp(state)
  const best = Math.max(mine, ...rows.map((row) => row.xp), 1)

  useEffect(() => {
    if (!supabase || !user) {
      setRows([])
      return
    }
    let active = true
    setLoading(true)
    setError(null)
    supabase
      .from('leaderboard_week')
      .select('username, user_id, xp')
      .order('xp', { ascending: false })
      .limit(20)
      .then(({ data, error: failure }) => {
        if (!active) return
        setLoading(false)
        if (failure) {
          setError('Не получилось загрузить таблицу. Попробуйте обновить страницу.')
          return
        }
        setRows((data ?? []) as Row[])
      })
    return () => {
      active = false
    }
  }, [user, state.xp])

  return (
    <div className="mx-auto max-w-3xl">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow">Лига недели</p>
          <h1 className="mt-3 text-[32px] font-medium sm:text-[36px]">Спокойная гонка</h1>
          <p className="mt-2 text-[13px] text-muted">{range}</p>
        </div>
        <div className="text-right">
          <p className="text-[28px] font-medium tabular-nums leading-none">{mine}</p>
          <p className="mt-1 text-[11px] text-faint">ваших XP за неделю</p>
        </div>
      </div>

      {!user ? (
        <div className="mt-8">
          <EmptyState
            title="Лига — для тех, кто вошёл"
            text="Создайте аккаунт, чтобы сохранять прогресс в облаке и видеть, как идут другие ученики. Без аккаунта всё работает локально."
          >
            <div className="flex flex-wrap justify-center gap-2.5">
              <Link to="/auth" className="btn btn-seal">
                Создать аккаунт <ArrowRight size={15} />
              </Link>
              <Link to="/path" className="btn btn-outline">
                Продолжить без аккаунта
              </Link>
            </div>
          </EmptyState>
        </div>
      ) : !cloudConfigured ? (
        <div className="mt-8">
          <EmptyState
            title="Синхронизация не настроена"
            text="Добавьте публичные ключи Supabase в .env — и лига заработает. Прогресс уже хранится на этом устройстве."
          />
        </div>
      ) : (
        <section className="panel mt-8 overflow-hidden">
          <div className="flex items-center justify-between border-b border-line px-5 py-4">
            <p className="text-[12.5px] font-medium">На этой неделе</p>
            {loading ? <Spinner className="h-4 w-4" /> : <p className="text-[11.5px] text-faint">{rows.length} участников</p>}
          </div>

          {error ? (
            <p className="px-5 py-8 text-center text-[13px] text-seal">{error}</p>
          ) : rows.length === 0 && !loading ? (
            <div className="px-5 py-10 text-center">
              <p className="font-kr text-[22px]">첫 번째</p>
              <p className="mt-2 text-[13px] text-muted">
                Вы пока единственный в этой лиге. Пройдите урок — счёт обновится автоматически.
              </p>
            </div>
          ) : (
            <ul className="divide-y divide-line">
              {rows.map((row, index) => {
                const isMe = row.user_id === user.id
                return (
                  <li
                    key={row.user_id}
                    className={isMe ? 'border-l-2 border-l-seal bg-seal-soft/40' : 'border-l-2 border-l-transparent'}
                  >
                    <div className="grid grid-cols-[36px_1fr_auto] items-center gap-3 px-5 py-3">
                      <span className="text-[12px] tabular-nums text-faint">{String(index + 1).padStart(2, '0')}</span>
                      <div className="min-w-0">
                        <p className="truncate text-[13.5px]">
                          {row.username}
                          {isMe ? <span className="ml-2 text-[10px] uppercase tracking-[0.14em] text-seal">вы</span> : null}
                        </p>
                        <Progress
                          value={row.xp}
                          max={best}
                          className="mt-1.5 h-1 bg-paper-deep"
                          barClassName={index === 0 ? 'bg-gold' : 'bg-pine/70'}
                        />
                      </div>
                      <span className="text-[12.5px] tabular-nums text-muted">{row.xp} XP</span>
                    </div>
                  </li>
                )
              })}
            </ul>
          )}
        </section>
      )}

      <div className="mt-5 flex gap-2.5 rounded-2xl border border-line bg-surface/60 px-4 py-3.5">
        <Info size={15} className="mt-0.5 shrink-0 text-faint" />
        <p className="text-[12px] leading-relaxed text-muted">
          В таблицу попадает только сумма XP за текущую неделю. В понедельник счёт обнуляется — можно спокойно
          начинать заново, не теряя общий прогресс.
        </p>
      </div>
    </div>
  )
}
