import { ArrowRight, Volume2 } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { Link, useSearchParams } from 'react-router'

import {
  GRAMMAR_MAP,
  WORD_MAP,
  type CourseGrammar,
  type CourseWord,
} from '../../data/course'
import { answerMatches } from '../../lib/exercises'
import { intervalLabel, plural } from '../../lib/format'
import { speak } from '../../lib/speech'
import { aheadIds, forecast, leechIds, previewInterval } from '../../lib/srs'
import { useLearner } from '../../lib/store'
import type { LearnerState, Rating, WordState } from '../../shared/types'
import { pageHint } from '../../shared/hints'
import { cn } from '../lib/cx'
import { EmptyState, Hint, Progress } from '../components/ui'

type Card = { kind: 'word'; word: CourseWord } | { kind: 'grammar'; card: CourseGrammar }

const RATINGS: { rating: Rating; label: string; className: string }[] = [
  { rating: 'again', label: 'Забыл', className: 'border-seal/40 bg-seal-soft text-seal' },
  { rating: 'hard', label: 'Трудно', className: 'border-line-strong bg-surface' },
  { rating: 'good', label: 'Помню', className: 'border-pine/30 bg-pine-soft text-pine' },
  { rating: 'easy', label: 'Легко', className: 'border-line bg-surface' },
]

const TYPEABLE = /^[а-яё][а-яё\s-]{1,29}$/i
const isTypeable = (ru: string): boolean => TYPEABLE.test(ru)

function wordCards(words: CourseWord[]): Card[] {
  return words.map((word) => ({ kind: 'word', word }))
}

function grammarCards(cards: CourseGrammar[]): Card[] {
  return cards.map((card) => ({ kind: 'grammar', card }))
}

function buildQueue(
  due: CourseWord[],
  dueGrammar: CourseGrammar[],
  state: LearnerState,
  weak: boolean,
): Card[] {
  if (weak) {
    const weakWords = leechIds(state.words)
      .map((id) => WORD_MAP.get(id))
      .filter((word): word is CourseWord => Boolean(word))
      .slice(0, 20)
    const weakGrammar = leechIds(state.grammar)
      .map((id) => GRAMMAR_MAP.get(id))
      .filter((card): card is CourseGrammar => Boolean(card))
      .slice(0, 8)
    return [...wordCards(weakWords), ...grammarCards(weakGrammar)]
  }
  return [...wordCards(due.slice(0, 20)), ...grammarCards(dueGrammar.slice(0, 10))]
}

function buildAhead(state: LearnerState): Card[] {
  const words = aheadIds(state.words, 8)
    .map((id) => WORD_MAP.get(id))
    .filter((word): word is CourseWord => Boolean(word))
  const grammar = aheadIds(state.grammar, 4)
    .map((id) => GRAMMAR_MAP.get(id))
    .filter((card): card is CourseGrammar => Boolean(card))
  return [...wordCards(words), ...grammarCards(grammar)]
}

export function Review() {
  const { due, dueGrammar, state, rateWord, rateGrammar } = useLearner()
  const [params] = useSearchParams()
  const weakMode = params.get('weak') === '1'
  const [queue, setQueue] = useState<Card[]>(() => buildQueue(due, dueGrammar, state, weakMode))
  const [revealed, setRevealed] = useState(false)
  const [typed, setTyped] = useState('')
  const [typedResult, setTypedResult] = useState<boolean | null>(null)
  const [rated, setRated] = useState(0)
  const [correct, setCorrect] = useState(0)
  const initial = useRef(queue.length)
  const repeats = useRef(new Map<string, number>())
  const current = queue[0]
  const currentKey = current
    ? current.kind === 'word'
      ? `w:${current.word.id}`
      : `g:${current.card.id}`
    : ''

  useEffect(() => {
    setRevealed(false)
    setTyped('')
    setTypedResult(null)
  }, [currentKey])

  // A Link to /review?weak=1 keeps this page mounted, so rebuild on mode change.
  useEffect(() => {
    const cards = buildQueue(due, dueGrammar, state, weakMode)
    initial.current = cards.length
    setQueue(cards)
    setRated(0)
    setCorrect(0)
  }, [weakMode])

  function rate(rating: Rating) {
    if (!current) return
    const key = currentKey
    if (current.kind === 'word') rateWord(current.word.id, rating)
    else rateGrammar(current.card.id, rating)

    setRated((value) => value + 1)
    if (rating !== 'again') setCorrect((value) => value + 1)
    setRevealed(false)
    setTyped('')
    setTypedResult(null)

    const seen = repeats.current.get(key) ?? 0
    const repeat = rating === 'again' && seen < 2
    if (repeat) repeats.current.set(key, seen + 1)
    setQueue((items) => {
      const rest = items.slice(1)
      return repeat ? [...rest, current] : rest
    })
  }

  function startAhead() {
    const cards = buildAhead(state)
    if (!cards.length) return
    initial.current = cards.length
    setRated(0)
    setCorrect(0)
    setQueue(cards)
  }

  useEffect(() => {
    function handle(event: KeyboardEvent) {
      const target = event.target as HTMLElement | null
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return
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

  const forecastWords = forecast(state.words)
  const forecastGrammar = forecast(state.grammar)
  const totals = {
    today: forecastWords.today + forecastGrammar.today,
    tomorrow: forecastWords.tomorrow + forecastGrammar.tomorrow,
    week: forecastWords.week + forecastGrammar.week,
  }
  const ahead = buildAhead(state)

  if (!current && rated === 0) {
    return (
      <div className="mx-auto max-w-2xl">
        <p className="eyebrow">{weakMode ? 'Слабые слова' : 'Повторение'}</p>
        <h1 className="mt-3 text-[30px] font-medium leading-tight sm:text-[36px]">
          {weakMode ? 'То, что не даётся' : 'Слова возвращаются по расписанию'}
        </h1>
        <p className="mt-3 text-[14px] leading-relaxed text-muted">
          {weakMode
            ? 'Здесь слова и правила, которые ты чаще всего забываешь. Оценка «Легко» постепенно выведет их из этого списка.'
            : 'Слова и грамматика из пройденных уроков — ровно тогда, когда мозг готов их забыть. Чем больше уроков ты проходишь, тем полезнее эта страница.'}
        </p>
        <Hint>{pageHint('review')}</Hint>

        <div className="mt-7 grid grid-cols-3 divide-x divide-line rounded-2xl border border-line bg-surface/70">
          {[
            { label: 'сегодня', value: totals.today },
            { label: 'завтра', value: totals.tomorrow },
            { label: 'за 7 дней', value: totals.week },
          ].map((item) => (
            <div key={item.label} className="px-3 py-4 text-center">
              <p className="text-[22px] font-medium tabular-nums leading-none">{item.value}</p>
              <p className="mt-1.5 text-[10.5px] text-faint">{item.label}</p>
            </div>
          ))}
        </div>

        <div className="mt-8">
          <EmptyState
            title={
              weakMode
                ? 'Пока нет трудных карточек'
                : Object.keys(state.words).length || Object.keys(state.grammar).length
                  ? 'На сегодня всё повторено'
                  : 'Пока нечего повторять'
            }
            text={
              weakMode
                ? 'Ошибайся смело: слова с тремя провалами попадут сюда автоматически.'
                : Object.keys(state.words).length || Object.keys(state.grammar).length
                  ? 'Следующая партия придёт завтра. Можно пройти новый урок, повторить заранее или потренировать хангыль.'
                  : 'Пройди первый урок — его слова и грамматика попадут в повторение автоматически.'
            }
          >
            <div className="flex flex-wrap justify-center gap-2.5">
              {ahead.length > 0 ? (
                <button type="button" className="btn btn-primary" onClick={startAhead}>
                  Повторить {ahead.length} заранее <ArrowRight size={15} />
                </button>
              ) : null}
              <Link to={weakMode ? '/review' : '/review?weak=1'} className="btn btn-outline">
                {weakMode ? 'Обычное повторение' : 'Трудные слова'}
              </Link>
              <Link to="/path" className="btn btn-outline">
                К курсу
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
        <h1 className="mt-3 text-[30px] font-medium sm:text-[36px]">Повторение закрыто</h1>
        <div className="panel mt-8 p-7 text-center sm:p-8">
          <p className="font-kr text-[26px]">수고했어요</p>
          <p className="mt-2 text-[13px] text-muted">Хорошая работа — так и закрепляется язык.</p>
          <div className="mt-7 grid grid-cols-2 divide-x divide-line rounded-2xl border border-line">
            <div className="px-4 py-4">
              <p className="text-[22px] font-medium tabular-nums">{rated}</p>
              <p className="mt-1 text-[11px] text-faint">
                {plural(rated, ['карточка', 'карточки', 'карточек'])}
              </p>
            </div>
            <div className="px-4 py-4">
              <p className="text-[22px] font-medium tabular-nums">
                {Math.round((correct / Math.max(rated, 1)) * 100)}%
              </p>
              <p className="mt-1 text-[11px] text-faint">без «Забыл»</p>
            </div>
          </div>
          <p className="mt-4 text-[12px] text-faint">
            Завтра вернётся {totals.tomorrow} {plural(totals.tomorrow, ['карточка', 'карточки', 'карточек'])}.
          </p>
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
  const stats: WordState | undefined =
    current.kind === 'word' ? state.words[current.word.id] : state.grammar[current.card.id]
  const difficult =
    current.kind === 'word'
      ? (state.words[current.word.id]?.lapses ?? 0) >= 3
      : (state.grammar[current.card.id]?.lapses ?? 0) >= 3
  const typeable = current.kind === 'word' && isTypeable(current.word.ru)

  function checkTyped(event: FormEvent) {
    event.preventDefault()
    if (current?.kind !== 'word') return
    const ok = answerMatches(current.word.ru, typed)
    setTypedResult(ok)
    if (ok) setRevealed(true)
  }

  return (
    <div className="mx-auto max-w-2xl">
      <div className="flex items-end justify-between gap-4">
        <div>
          <p className="eyebrow">{weakMode ? 'Трудные карточки' : 'Повторение'}</p>
          <h1 className="mt-2 text-[24px] font-medium sm:text-[30px]">
            {current.kind === 'word' ? 'Вспомните слово' : 'Вспомните правило'}
          </h1>
        </div>
        <p className="text-[12px] tabular-nums text-faint">
          Осталось: {remaining} {plural(remaining, ['карточка', 'карточки', 'карточек'])}
        </p>
      </div>
      <Progress value={done} max={Math.max(initial.current, 1)} className="mt-4 h-1" barClassName="bg-ink" />

      <div className="panel mt-5 px-5 py-7 text-center sm:px-10 sm:py-10">
        {current.kind === 'word' ? (
          <>
            <p className="eyebrow">
              Из урока · {current.word.lessonId}
              {difficult ? <span className="ml-2 text-seal">трудное</span> : null}
            </p>
            <p className="mt-5 font-kr text-[46px] font-bold leading-tight sm:text-[54px]">{current.word.ko}</p>
            <p className="mt-2 text-[12px] tracking-wide text-faint">{current.word.rom}</p>
            <button
              type="button"
              onClick={() => speak(current.word.ko)}
              className="mx-auto mt-4 grid h-10 w-10 place-items-center rounded-full border border-line bg-surface text-muted transition hover:border-ink hover:text-ink"
              aria-label="Прослушать слово"
            >
              <Volume2 size={16} />
            </button>

            {!revealed && typeable ? (
              <form onSubmit={checkTyped} className="mx-auto mt-6 max-w-[320px]">
                <label className="block text-[11.5px] text-muted" htmlFor="review-answer">
                  Введи перевод по-русски
                </label>
                <input
                  id="review-answer"
                  value={typed}
                  onChange={(event) => {
                    setTyped(event.target.value)
                    setTypedResult(null)
                  }}
                  className="input mt-2 h-12 text-center text-[17px]"
                  placeholder="перевод"
                  autoCapitalize="none"
                  autoCorrect="off"
                  autoComplete="off"
                  spellCheck={false}
                  enterKeyHint="done"
                  lang="ru"
                />
                <div className="mt-2 flex justify-center gap-2">
                  <button type="submit" className="btn btn-primary btn-sm" disabled={!typed.trim()}>
                    Проверить
                  </button>
                </div>
                {typedResult === false ? (
                  <p className="mt-2 text-[11.5px] leading-snug text-seal">
                    Не совпало. Можно попробовать ещё раз или открыть перевод.
                  </p>
                ) : null}
              </form>
            ) : null}

            <div className="mt-6 border-t border-line pt-5">
              {revealed ? (
                <p className="text-[20px] leading-snug sm:text-[21px]">{current.word.ru}</p>
              ) : (
                <button type="button" className="btn btn-outline" onClick={() => setRevealed(true)}>
                  Показать перевод <span className="kbd">space</span>
                </button>
              )}
            </div>
          </>
        ) : (
          <>
            <p className="eyebrow">Грамматика · раздел {current.card.unitNumber}</p>
            <p className="mt-5 font-kr text-[26px] font-bold leading-snug sm:text-[32px]">{current.card.pattern}</p>
            <p className="mt-1.5 text-[12.5px] text-muted">{current.card.ru}</p>

            <div className="mt-6 border-t border-line pt-5">
              {revealed ? (
                <div className="text-left">
                  <p className="text-[13px] leading-relaxed text-muted">{current.card.note}</p>
                  <div className="mt-3 space-y-2.5">
                    {current.card.examples.map((example) => (
                      <div key={example.ko} className="flex items-start gap-2">
                        <div className="min-w-0 flex-1">
                          <p className="font-kr text-[15.5px] leading-snug">{example.ko}</p>
                          <p className="mt-0.5 text-[11px] text-faint">{example.rom}</p>
                          <p className="mt-0.5 text-[12px] text-muted">{example.ru}</p>
                        </div>
                        <button
                          type="button"
                          onClick={() => speak(example.ko)}
                          className="mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-full border border-line text-muted"
                          aria-label={`Прослушать: ${example.ko}`}
                        >
                          <Volume2 size={14} />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <button type="button" className="btn btn-outline" onClick={() => setRevealed(true)}>
                  Показать правило <span className="kbd">space</span>
                </button>
              )}
            </div>
          </>
        )}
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
                {intervalLabel(previewInterval(stats, item.rating))}
              </span>
              <span className="kbd mt-0.5 opacity-60">{index + 1}</span>
            </button>
          ))}
        </div>
      ) : (
        <p className="mt-4 text-center text-[12px] text-faint">
          Сначала честно вспомните — потом проверяйте. Ввод ответа делает самооценку точнее.
        </p>
      )}

      <p className="mt-6 text-center text-[11.5px] leading-relaxed text-faint">
        Оценка влияет только на дату следующего показа. «Забыл» вернёт карточку через десять минут.
      </p>
    </div>
  )
}
