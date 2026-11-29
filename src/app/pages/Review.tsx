import { ArrowRight, Volume2 } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router'

import { intervalLabel, plural } from '../../lib/format'
import { speak } from '../../lib/speech'
import { previewInterval } from '../../lib/srs'
import { useLearner } from '../../lib/store'
import type { Rating } from '../../shared/types'
import { cn } from '../lib/cx'
import { EmptyState, Progress } from '../components/ui'

const RATINGS: { rating: Rating; label: string; className: string }[] = [
  { rating: 'again', label: 'Забыл', className: 'border-seal/40 bg-seal-soft text-seal' },
  { rating: 'hard', label: 'Трудно', className: 'border-line-strong bg-surface' },
  { rating: 'good', label: 'Помню', className: 'border-pine/30 bg-pine-soft text-pine' },
  { rating: 'easy', label: 'Легко', className: 'border-line bg-surface' },
]

export function Review() {
  const { due, state, rateWord } = useLearner()
  const [queue, setQueue] = useState(() => due.slice(0, 20))
  const [revealed, setRevealed] = useState(false)
  const [rated, setRated] = useState(0)
  const [correct, setCorrect] = useState(0)
  const initial = useRef(queue.length)
  const repeats = useRef(new Map<string, number>())
  const current = queue[0]

  function rate(rating: Rating) {
    if (!current) return
    rateWord(current.id, rating)
    setRated((value) => value + 1)
    if (rating !== 'again') setCorrect((value) => value + 1)
    setRevealed(false)
    const seen = repeats.current.get(current.id) ?? 0
    const repeat = rating === 'again' && seen < 2
    if (repeat) repeats.current.set(current.id, seen + 1)
    setQueue((items) => {
      const rest = items.slice(1)
      return repeat ? [...rest, current] : rest
    })
  }

  useEffect(() => {
    function handle(event: KeyboardEvent) {
      if (!current) return
      if (event.code === 'Space') {
        event.preventDefault()
        if (!revealed) setRevealed(true)
        return
      }
      if (revealed && ['1', '2', '3', '4'].includes(event.key)) {
        const rating = RATINGS[Number(event.key) - 1]?.rating
        if (rating) rate(rating)
      }
    }
    window.addEventListener('keydown', handle)
    return () => window.removeEventListener('keydown', handle)
  })

  if (!current && rated === 0) {
    return (
      <div className="mx-auto max-w-2xl">
        <p className="eyebrow">Повторение</p>
        <h1 className="mt-3 text-[32px] font-medium sm:text-[36px]">Слова возвращаются по расписанию</h1>
        <p className="mt-3 text-[14px] leading-relaxed text-muted">
          Здесь появляются слова из пройденных уроков — ровно тогда, когда мозг готов их забыть. Чем больше
          уроков вы прошли, тем полезнее эта страница.
        </p>
        <div className="mt-8">
          <EmptyState
            title={Object.keys(state.words).length ? 'На сегодня всё повторено' : 'Пока нечего повторять'}
            text={
              Object.keys(state.words).length
                ? 'Следующая партия придёт завтра. Можно пройти новый урок или потренировать хангыль.'
                : 'Пройдите первый урок — его слова попадут в повторение автоматически.'
            }
          >
            <div className="flex flex-wrap justify-center gap-2.5">
              <Link to="/path" className="btn btn-primary">
                К курсу <ArrowRight size={15} />
              </Link>
              <Link to="/hangul" className="btn btn-outline">
                Тренажёр хангыля
              </Link>
            </div>
          </EmptyState>
        </div>
      </div>
    )
  }

  if (!current) {
    return (
      <div className="mx-auto max-w-2xl">
        <p className="eyebrow">Повторение</p>
        <h1 className="mt-3 text-[32px] font-medium sm:text-[36px]">Повторение закрыто</h1>
        <div className="panel mt-8 p-8 text-center">
          <p className="font-kr text-[26px]">수고했어요</p>
          <p className="mt-2 text-[13px] text-muted">Хорошая работа — так и закрепляется язык.</p>
          <div className="mt-7 grid grid-cols-2 divide-x divide-line rounded-2xl border border-line">
            <div className="px-4 py-4">
              <p className="text-[22px] font-medium tabular-nums">{rated}</p>
              <p className="mt-1 text-[11px] text-faint">карточек</p>
            </div>
            <div className="px-4 py-4">
              <p className="text-[22px] font-medium tabular-nums">{Math.round((correct / Math.max(rated, 1)) * 100)}%</p>
              <p className="mt-1 text-[11px] text-faint">с первого раза</p>
            </div>
          </div>
          <div className="mt-7 flex flex-col gap-2.5">
            <Link to="/" className="btn btn-primary">
              На главную <ArrowRight size={15} />
            </Link>
            <Link to="/path" className="btn btn-outline">
              Продолжить курс
            </Link>
          </div>
        </div>
      </div>
    )
  }

  const remaining = queue.length
  const done = Math.max(0, initial.current - remaining)
  const wordState = state.words[current.id]

  return (
    <div className="mx-auto max-w-2xl">
      <div className="flex items-end justify-between gap-4">
        <div>
          <p className="eyebrow">Повторение</p>
          <h1 className="mt-2 text-[26px] font-medium sm:text-[30px]">Вспомните слово</h1>
        </div>
        <p className="text-[12px] tabular-nums text-faint">
          {remaining} {plural(remaining, ['слово', 'слова', 'слов'])} осталось
        </p>
      </div>
      <Progress value={done} max={Math.max(initial.current, 1)} className="mt-4 h-1" barClassName="bg-ink" />

      <div className="panel mt-6 px-6 py-10 text-center sm:px-10 sm:py-12">
        <p className="eyebrow">Из урока · {current.lessonId}</p>
        <p className="mt-6 font-kr text-[52px] font-bold leading-tight sm:text-[58px]">{current.ko}</p>
        <p className="mt-2 text-[12px] tracking-wide text-faint">{current.rom}</p>
        <button
          type="button"
          onClick={() => speak(current.ko)}
          className="mx-auto mt-5 grid h-10 w-10 place-items-center rounded-full border border-line bg-surface text-muted transition hover:border-ink hover:text-ink"
          aria-label="Прослушать слово"
        >
          <Volume2 size={16} />
        </button>

        <div className="mt-8 border-t border-line pt-6">
          {revealed ? (
            <p className="text-[21px]">{current.ru}</p>
          ) : (
            <button type="button" className="btn btn-outline" onClick={() => setRevealed(true)}>
              Показать перевод <span className="kbd">space</span>
            </button>
          )}
        </div>
      </div>

      {revealed ? (
        <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
          {RATINGS.map((item, index) => (
            <button
              key={item.rating}
              type="button"
              onClick={() => rate(item.rating)}
              className={cn(
                'flex flex-col items-center gap-1 rounded-xl border px-2 py-3 transition hover:border-ink',
                item.className,
              )}
            >
              <span className="text-[13px] font-medium">{item.label}</span>
              <span className="text-[10px] tabular-nums opacity-70">
                {intervalLabel(previewInterval(wordState, item.rating))}
              </span>
              <span className="kbd mt-0.5 opacity-60">{index + 1}</span>
            </button>
          ))}
        </div>
      ) : (
        <p className="mt-4 text-center text-[12px] text-faint">
          Сначала честно вспомните значение — потом проверяйте.
        </p>
      )}

      <p className="mt-6 text-center text-[11.5px] leading-relaxed text-faint">
        Оценка влияет только на дату следующего показа. «Забыл» вернёт слово через десять минут.
      </p>
    </div>
  )
}
