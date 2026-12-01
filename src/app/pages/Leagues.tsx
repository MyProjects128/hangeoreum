import { ArrowRight, Info } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { formatLongDate, plural, weekKey, weeklyXp } from '../../lib/format'
import { useLearner } from '../../lib/store'
import { supabase } from '../../lib/supabase'
import { pageHint } from '../../shared/hints'
import { EmptyState, Hint, Progress, Spinner } from '../components/ui'

interface Row {
  rank: number
  username: string
  xp: number
  is_me: boolean
  division: string
  cohort: number
}

interface Meta {
  week: string
  division: string
  cohort: number
}

const DIVISIONS: Record<string, { ru: string; note: string }> = {
  paper: { ru: 'Бумажная лига', note: 'первая ступень' },
  ink: { ru: 'Чернильная лига', note: 'для тех, кто держит ритм' },
  seal: { ru: 'Алая лига', note: 'верхняя ступень' },
}

export function Leagues() {
  const { user, state, cloudConfigured } = useLearner()
  const [rows, setRows] = useState<Row[]>([])
  const [meta, setMeta] = useState<Meta | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const fallbackWeek = weekKey()
  const week = meta?.week ?? fallbackWeek
  const start = new Date(`${week}T12:00:00`)
  const end = new Date(start)
  end.setDate(start.getDate() + 6)
  const range = `${formatLongDate(start)} — ${formatLongDate(end)}`
  const division = DIVISIONS[meta?.division ?? 'paper'] ?? DIVISIONS.paper
  const myRow = rows.find((row) => row.is_me)
  const mine = myRow?.xp ?? weeklyXp(state)
  const best = Math.max(mine, ...rows.map((row) => row.xp), 1)

  useEffect(() => {
    if (!supabase || !user) {
      setRows([])
      setMeta(null)
      return
    }
    let active = true
    setLoading(true)
    setError(null)

    void (async () => {
      // Opening the league also pushes the local week total, so the table matches.
      const { error: syncError } = await supabase.rpc('weekly_sync', { p_xp: weeklyXp(state) })
      if (!active) return
      if (syncError) {
        setLoading(false)
        setError('Не получилось синхронизировать неделю. Попробуй обновить страницу.')
        return
      }
      const { data: joined, error: joinError } = await supabase.rpc('league_join')
      if (!active) return
      if (joinError) {
        setLoading(false)
        setError('Не получилось открыть лигу. Попробуй обновить страницу.')
        return
      }
      const { data, error: tableError } = await supabase.rpc('league_table')
      if (!active) return
      setLoading(false)
      if (tableError) {
        setError('Не получилось загрузить таблицу. Попробуй обновить страницу.')
        return
      }
      const joinedRow = (joined?.[0] as Meta | undefined) ?? null
      setMeta(joinedRow)
      setRows((data ?? []) as Row[])
    })()

    return () => {
      active = false
    }
  }, [user, state.xp])

  return (
    <div className="mx-auto max-w-3xl">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow">
            {division.ru} {meta ? `· группа ${meta.cohort}` : '· лига недели'}
          </p>
          <h1 className="mt-3 text-[30px] font-medium sm:text-[36px]">Спокойная гонка</h1>
          <p className="mt-2 text-[13px] text-muted">{range}</p>
          <Hint className="mt-3">{pageHint('leagues')}</Hint>
        </div>
        <div className="text-right">
          <p className="text-[28px] font-medium tabular-nums leading-none">{mine}</p>
          <p className="mt-1 text-[11px] text-faint">XP за неделю</p>
        </div>
      </div>

      {!user ? (
        <div className="mt-8">
          <EmptyState
            title="Лига — для тех, кто вошёл"
            text="Создай аккаунт, чтобы сохранять прогресс в облаке и видеть, как идут другие ученики. Без аккаунта всё работает локально."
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
            text="Добавь публичные ключи Supabase в .env — и лига заработает. Прогресс уже хранится на этом устройстве."
          />
        </div>
      ) : (
        <section className="panel mt-8 overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-5 py-4">
            <div>
              <p className="text-[12.5px] font-medium">{division.ru}</p>
              <p className="mt-0.5 text-[11px] text-faint">
                {division.note}
                {meta ? ` · до 30 человек в группе` : ''}
              </p>
            </div>
            {loading ? (
              <Spinner className="h-4 w-4" />
            ) : (
              <p className="text-[11.5px] text-faint">
                {rows.length} {plural(rows.length, ['участник', 'участника', 'участников'])}
              </p>
            )}
          </div>

          {error ? (
            <p className="px-5 py-8 text-center text-[13px] text-seal">{error}</p>
          ) : rows.length === 0 && !loading ? (
            <div className="px-5 py-10 text-center">
              <p className="font-kr text-[22px]">첫 번째</p>
              <p className="mt-2 text-[13px] text-muted">
                В группе пока только ты. Пройди урок — счёт обновится автоматически.
              </p>
            </div>
          ) : (
            <ul className="divide-y divide-line">
              {rows.map((row) => {
                const top = row.rank <= 3
                const bottom = rows.length >= 10 && row.rank > rows.length - 5
                return (
                  <li
                    key={`${row.rank}-${row.username}`}
                    className={
                      row.is_me
                        ? 'border-l-2 border-l-seal bg-seal-soft/40'
                        : 'border-l-2 border-l-transparent'
                    }
                  >
                    <div className="grid grid-cols-[36px_1fr_auto] items-center gap-3 px-4 py-3 sm:px-5">
                      <span
                        className={
                          top
                            ? 'text-[12px] font-medium tabular-nums text-gold'
                            : bottom
                              ? 'text-[12px] tabular-nums text-seal/70'
                              : 'text-[12px] tabular-nums text-faint'
                        }
                      >
                        {String(row.rank).padStart(2, '0')}
                      </span>
                      <div className="min-w-0">
                        <p className="truncate text-[13.5px]">
                          {row.username}
                          {row.is_me ? (
                            <span className="ml-2 text-[10px] uppercase tracking-[0.14em] text-seal">ты</span>
                          ) : null}
                          {top && rows.length >= 4 ? (
                            <span className="ml-2 text-[9px] uppercase tracking-[0.12em] text-gold">выше</span>
                          ) : null}
                          {bottom ? (
                            <span className="ml-2 text-[9px] uppercase tracking-[0.12em] text-seal/70">ниже</span>
                          ) : null}
                        </p>
                        <Progress
                          value={row.xp}
                          max={best}
                          className="mt-1.5 h-1 bg-paper-deep"
                          barClassName={top ? 'bg-gold' : row.is_me ? 'bg-seal' : 'bg-pine/70'}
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
          Группы до 30 человек: первые три места поднимаются в следующую лигу, последние пять опускаются.
          Неделя начинается в понедельник по Москве — счёт обнуляется, общий прогресс остаётся. Неделю,
          группу и место считает сервер, а не браузер.
        </p>
      </div>
    </div>
  )
}
