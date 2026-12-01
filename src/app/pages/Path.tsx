import { Check, Lock, Play, Star } from 'lucide-react'
import { Link, useNavigate } from 'react-router'

import { COURSE, LESSONS, TOTAL_LESSONS, nextLessonAfter, type LessonEntry } from '../../data/course'
import { useLearner } from '../../lib/store'
import { cn } from '../lib/cx'
import { pageHint } from '../../shared/hints'
import { Hint, LevelChip, Progress } from '../components/ui'

const LEVELS = ['A0', 'A1', 'A2', 'B1'] as const

export function Path() {
  const { state } = useLearner()
  const navigate = useNavigate()
  const next = nextLessonAfter(state.lessons)
  const completed = Object.keys(state.lessons).length
  const done = (entry: LessonEntry) => entry.lesson.id in state.lessons

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-6">
        <div>
          <p className="eyebrow">Курс</p>
          <h1 className="mt-3 text-[32px] font-medium leading-tight sm:text-[38px]">От 한글 до разговора</h1>
          <p className="mt-3 max-w-[60ch] text-[14px] leading-relaxed text-muted">
            {TOTAL_LESSONS} уроков · от хангыля до уверенного B1. Уроки открываются по порядку — так проще не
            потеряться, а пройденное возвращается в повторение по интервалам.
          </p>
          <Hint>{pageHint('path')}</Hint>
        </div>
        <div className="min-w-[210px]">
          <div className="flex justify-between text-[12px] text-muted">
            <span>{completed} из {TOTAL_LESSONS}</span>
            <span className="tabular-nums">{Math.round((completed / TOTAL_LESSONS) * 100)}%</span>
          </div>
          <Progress value={completed} max={TOTAL_LESSONS} className="mt-2 h-1" />
          <div className="mt-3 flex justify-between">
            {LEVELS.map((level) => (
              <span
                key={level}
                className={cn(
                  'text-[10px] tracking-[0.16em]',
                  currentLevel(state.lessons) === level ? 'text-seal' : 'text-faint',
                )}
              >
                {level}
              </span>
            ))}
          </div>
        </div>
      </div>

      <div className="mt-12 space-y-14">
        {COURSE.map((unit) => {
          const unitDone = unit.lessons.filter((lesson) => lesson.id in state.lessons).length
          return (
            <section key={unit.id} aria-labelledby={`unit-${unit.id}`}>
              <div className="flex items-end justify-between gap-4 border-b border-line pb-4">
                <div className="flex items-baseline gap-4">
                  <span className="font-kr text-[13px] tabular-nums text-faint">
                    {String(unit.number).padStart(2, '0')}
                  </span>
                  <div>
                    <h2 id={`unit-${unit.id}`} className="font-kr text-[24px] font-bold leading-tight">
                      {unit.ko}
                    </h2>
                    <p className="mt-0.5 text-[12.5px] text-muted">
                      {unit.ru} · {unit.about}
                    </p>
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-3">
                  <LevelChip level={unit.level} />
                  <span className="text-[11.5px] tabular-nums text-faint">
                    {unitDone}/{unit.lessons.length}
                  </span>
                </div>
              </div>

              <ol className="relative mt-2">
                <span
                  aria-hidden
                  className="absolute inset-y-6 left-[27px] w-px bg-line sm:left-1/2"
                />
                {unit.lessons.map((lesson, index) => {
                  const entry = LESSONS.find((item) => item.lesson.id === lesson.id)!
                  const isDone = done(entry)
                  const isCurrent = lesson.id === next.lesson.id
                  const locked = !isDone && !isCurrent
                  const stars = state.lessons[lesson.id]?.stars ?? 0
                  return (
                    <li
                      key={lesson.id}
                      className={cn(
                        'relative mt-3 flex items-center gap-4 first:mt-3 sm:w-[calc(50%+28px)]',
                        index % 2 === 0
                          ? 'sm:flex-row-reverse sm:text-right'
                          : 'sm:ml-auto sm:flex-row sm:text-left',
                      )}
                    >
                      <button
                        type="button"
                        disabled={locked}
                        onClick={() => navigate(`/lesson/${lesson.id}`)}
                        aria-label={`${lesson.ko}: ${locked ? 'закрыт' : isDone ? 'пройден' : 'начать'}`}
                        className={cn(
                          'relative z-10 grid h-14 w-14 shrink-0 place-items-center rounded-full border-2 transition',
                          isDone && 'border-pine bg-pine text-paper hover:bg-[#254634]',
                          isCurrent && 'border-seal bg-seal-soft text-seal shadow-[0_0_0_5px_var(--color-paper),0_0_0_6px_var(--color-seal)]',
                          locked && 'cursor-not-allowed border-line bg-paper-deep/60 text-faint',
                        )}
                      >
                        {isDone ? (
                          <Check size={22} strokeWidth={2.4} />
                        ) : locked ? (
                          <Lock size={17} strokeWidth={1.8} />
                        ) : (
                          <Play size={19} strokeWidth={2} className="ml-0.5 fill-current" />
                        )}
                      </button>

                      <div className="min-w-0 flex-1">
                        <p className="font-kr text-[17px] leading-tight">
                          {lesson.ko}
                          {isCurrent ? (
                            <span className="ml-2 align-middle text-[9px] uppercase tracking-[0.16em] text-seal">
                              дальше
                            </span>
                          ) : null}
                        </p>
                        <p className="mt-0.5 text-[12px] text-muted">
                          {lesson.ru} · {lesson.kind === 'words' ? `${lesson.vocab.length} слов` : `${lesson.letters.length} букв`}
                        </p>
                        {isDone ? (
                          <span className="mt-1 inline-flex gap-0.5 text-seal" aria-label={`${stars} из 3 звёзд`}>
                            {[0, 1, 2].map((star) => (
                              <Star
                                key={star}
                                size={10}
                                className={star < stars ? 'fill-seal' : 'text-line-strong'}
                                strokeWidth={1.4}
                              />
                            ))}
                          </span>
                        ) : null}
                      </div>
                    </li>
                  )
                })}
              </ol>
            </section>
          )
        })}
      </div>

      <p className="mt-14 border-t border-line pt-6 text-center text-[12px] text-faint">
        Хочешь повторить слова? <Link to="/review" className="text-seal underline decoration-seal/30 underline-offset-4">Открой повторение</Link>.
      </p>
    </div>
  )
}

function currentLevel(lessons: Record<string, unknown>) {
  const doneUnits = COURSE.filter((unit) => unit.lessons.every((lesson) => lesson.id in lessons))
  return doneUnits.length ? doneUnits[doneUnits.length - 1].level : 'A0'
}
