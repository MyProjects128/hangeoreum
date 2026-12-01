import { Flame, RotateCcw } from 'lucide-react'
import { useState } from 'react'
import { TOTAL_LESSONS, TOTAL_WORDS, WORDS } from '../../data/course'
import { pageHint } from '../../shared/hints'
import { achievements, courseProgress } from '../../lib/achievements'
import {
  countStreak,
  daysAgo,
  levelForXp,
  localDayLabel,
  strengthOf,
  todayKey,
  weeklyXp,
} from '../../lib/format'
import { useLearner } from '../../lib/store'
import { cn } from '../lib/cx'
import { Hint, Progress } from '../components/ui'

export function Stats() {
  const { state, reset } = useLearner()
  const [resetting, setResetting] = useState(false)
  const progress = courseProgress(state)
  const level = levelForXp(state.xp)
  const streak = Math.max(state.streak, countStreak(state.days))
  const badges = achievements(state)
  const week = weeklyXp(state)

  const days = Array.from({ length: 14 }, (_, index) => {
    const key = todayKey(daysAgo(13 - index))
    return { key, xp: state.days[key]?.xp ?? 0 }
  })
  const maxDay = Math.max(10, ...days.map((day) => day.xp))

  let learning = 0
  let strong = 0
  for (const word of WORDS) {
    const strength = strengthOf(state.words[word.id])
    if (strength === 'learning') learning += 1
    if (strength === 'strong') strong += 1
  }
  const accuracy = state.reviews.total ? Math.round((state.reviews.correct / state.reviews.total) * 100) : progress.accuracy

  async function handleReset() {
    if (!window.confirm('Сбросить весь прогресс? Уроки, слова и серия обнулятся. Это нельзя отменить.')) return
    setResetting(true)
    await reset()
    setResetting(false)
  }

  return (
    <div className="mx-auto max-w-4xl">
      <p className="eyebrow">Прогресс</p>
      <h1 className="mt-3 text-[32px] font-medium sm:text-[36px]">Твой маршрут</h1>
      <Hint>{pageHint('stats')}</Hint>

      <section className="panel mt-7 overflow-hidden">
        <div className="grid md:grid-cols-[1.3fr_1fr]">
          <div className="p-6 sm:p-8">
            <div className="flex items-baseline justify-between">
              <div>
                <p className="eyebrow">Уровень</p>
                <p className="mt-2 text-[44px] font-medium leading-none tabular-nums">{level.level}</p>
              </div>
              <p className="text-[13px] text-muted">
                {state.xp} XP всего · {week} за неделю
              </p>
            </div>
            <Progress value={level.into} max={level.need} className="mt-5 h-1.5" />
            <p className="mt-2 text-[12px] text-faint">
              До следующего уровня — {level.need - level.into} XP
            </p>
            <div className="mt-6 grid grid-cols-3 gap-4 border-t border-line pt-5">
              <Stat label="дней подряд" value={streak} />
              <Stat label="лучшая серия" value={state.bestStreak} />
              <Stat label="слов в памяти" value={progress.words} />
            </div>
          </div>
          <div className="border-t border-line bg-paper/40 p-6 sm:p-8 md:border-l md:border-t-0">
            <p className="eyebrow">Курс</p>
            <div className="mt-4 space-y-4">
              <div>
                <div className="flex justify-between text-[12px] text-muted">
                  <span>уроки</span>
                  <span className="tabular-nums">{progress.lessons} / {TOTAL_LESSONS}</span>
                </div>
                <Progress value={progress.lessons} max={TOTAL_LESSONS} className="mt-1.5 h-1" />
              </div>
              <div>
                <div className="flex justify-between text-[12px] text-muted">
                  <span>слова</span>
                  <span className="tabular-nums">{progress.words} / {TOTAL_WORDS}</span>
                </div>
                <Progress value={progress.words} max={TOTAL_WORDS} className="mt-1.5 h-1" barClassName="bg-pine" />
              </div>
              <div>
                <div className="flex justify-between text-[12px] text-muted">
                  <span>точность упражнений</span>
                  <span className="tabular-nums">{progress.accuracy}%</span>
                </div>
                <Progress value={progress.accuracy} max={100} className="mt-1.5 h-1" barClassName="bg-gold" />
              </div>
            </div>
            <p className="mt-6 text-[11.5px] leading-relaxed text-faint">
              Уровень растёт от любого действия: урок, повторение, тренажёр алфавита.
            </p>
          </div>
        </div>
      </section>

      <section className="panel mt-5 p-6 sm:p-7">
        <div className="flex items-end justify-between">
          <div>
            <p className="eyebrow">Активность</p>
            <p className="mt-2 text-[13px] text-muted">Последние две недели</p>
          </div>
          <p className="text-[12px] tabular-nums text-faint">
            {days.reduce((sum, day) => sum + day.xp, 0)} XP
          </p>
        </div>
        <div className="mt-6 flex h-28 items-end gap-1.5">
          {days.map((day) => (
            <div key={day.key} className="group flex h-full flex-1 flex-col items-center justify-end gap-2">
              <div className="flex w-full flex-1 items-end">
                <div
                  className={cn(
                    'w-full rounded-t-[3px] transition-all',
                    day.xp > 0 ? 'bg-seal/80' : 'bg-paper-deep',
                  )}
                  style={{ height: `${day.xp > 0 ? Math.max(8, (day.xp / maxDay) * 100) : 4}%` }}
                  title={`${day.key}: ${day.xp} XP`}
                />
              </div>
              <span className="text-[9.5px] text-faint">{localDayLabel(day.key)}</span>
            </div>
          ))}
        </div>
      </section>

      <section className="panel mt-5 p-6 sm:p-7">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="eyebrow">Слова</p>
            <p className="mt-2 text-[13px] text-muted">
              {progress.words} в работе · {strong} закреплены · {learning} пока в процессе
            </p>
          </div>
          <p className="text-[12px] tabular-nums text-faint">{TOTAL_WORDS} слов в курсе</p>
        </div>
        <div className="mt-4 flex h-2 overflow-hidden rounded-full bg-paper-deep">
          <div className="bg-pine" style={{ width: `${(strong / TOTAL_WORDS) * 100}%` }} />
          <div className="bg-seal/50" style={{ width: `${(learning / TOTAL_WORDS) * 100}%` }} />
        </div>
        <div className="mt-3 flex flex-wrap gap-4 text-[11px] text-faint">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-1.5 w-4 rounded-full bg-pine" /> в памяти
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-1.5 w-4 rounded-full bg-seal/50" /> повторяются
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-1.5 w-4 rounded-full bg-paper-deep" /> ещё не встречались
          </span>
        </div>
      </section>

      <section className="mt-9">
        <div className="flex items-baseline justify-between">
          <h2 className="text-[20px] font-medium">Достижения</h2>
          <p className="text-[11.5px] text-faint">
            {badges.filter((badge) => badge.done).length} из {badges.length}
          </p>
        </div>
        <div className="mt-4 grid gap-2.5 sm:grid-cols-2">
          {badges.map((badge) => (
            <div
              key={badge.id}
              className={cn(
                'rounded-2xl border px-4 py-3.5 transition',
                badge.done ? 'border-seal/25 bg-seal-soft/50' : 'border-line bg-surface/60',
              )}
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className={cn('text-[13.5px] font-medium', !badge.done && 'text-muted')}>{badge.title}</p>
                  <p className="mt-0.5 text-[11.5px] leading-relaxed text-faint">{badge.note}</p>
                </div>
                <span className={cn('text-[11px] tabular-nums', badge.done ? 'text-seal' : 'text-faint')}>
                  {badge.done ? '✓' : `${badge.value}/${badge.target}`}
                </span>
              </div>
              {!badge.done ? (
                <Progress value={badge.value} max={badge.target} className="mt-3 h-[3px]" />
              ) : null}
            </div>
          ))}
        </div>
      </section>

      <div className="mt-10 flex flex-wrap items-end justify-between gap-4 border-t border-line pt-5">
        <div className="flex items-start gap-2.5">
          <Flame size={15} className="mt-0.5 text-seal" />
          <p className="max-w-[46ch] text-[12px] leading-relaxed text-faint">
            Точность повторений — {accuracy}%. Если она падает, не страшно: интервалы просто станут короче.
          </p>
        </div>
        <button
          type="button"
          onClick={handleReset}
          disabled={resetting}
          className="inline-flex items-center gap-1.5 text-[11.5px] text-faint underline decoration-line-strong underline-offset-4 transition hover:text-seal"
        >
          <RotateCcw size={12} /> Сбросить прогресс
        </button>
      </div>
    </div>
  )
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div>
      <p className="text-[22px] font-medium tabular-nums leading-none">{value}</p>
      <p className="mt-1.5 text-[10.5px] leading-tight text-faint">{label}</p>
    </div>
  )
}
