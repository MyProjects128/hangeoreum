import { ArrowRight, Check, Flame, Lock, Volume2, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Link, Navigate, useNavigate, useParams } from 'react-router'

import { LESSONS, WORDS, getLesson, wordsOfLesson, type LessonEntry } from '../../data/course'
import { answerMatches, buildExercises, type Exercise } from '../../lib/exercises'
import { hasKoreanVoice, speak, watchVoices } from '../../lib/speech'
import { useLearner } from '../../lib/store'
import { cn } from '../lib/cx'
import { lessonHint, practiceLine, whyLabel } from '../../shared/hints'
import { doneLine, explainLine, introLine, runLine } from '../../shared/mascot'
import { SPECIAL } from '../../shared/types'
import { Mascot } from '../components/Mascot'
import { AudioButton, Hint, Progress, Stars } from '../components/ui'

export function LessonPage() {
  const { id } = useParams()
  const entry = getLesson(id)
  if (!entry) return <Navigate to="/path" replace />
  return <LessonRunner key={entry.lesson.id} entry={entry} />
}

type Stage = 'intro' | 'explain' | 'run' | 'done'

interface Result {
  stars: number
  accuracy: number
  xp: number
}

const EXERCISE_PRAISE = ['Так держать.', 'Хорошо.', 'Точно.', 'Запомнилось.', 'Верно.']

function LessonRunner({ entry }: { entry: LessonEntry }) {
  const { lesson, unit } = entry
  const navigate = useNavigate()
  const { state, due, completeLesson } = useLearner()
  const [exercises] = useState<Exercise[]>(() =>
    buildExercises(lesson, {
      reviewWords: due.filter((word) => word.lessonId !== lesson.id).slice(0, 3),
      unitWords: WORDS.filter((word) => word.unitId === unit.id && word.lessonId !== lesson.id),
    }),
  )
  const [queue, setQueue] = useState<Exercise[]>(exercises)
  const [pos, setPos] = useState(0)
  const [stage, setStage] = useState<Stage>('intro')
  const [result, setResult] = useState<Result | null>(null)
  const [praise] = useState(() => EXERCISE_PRAISE[Math.floor(Math.random() * EXERCISE_PRAISE.length)])

  const wrongIds = useRef(new Set<string>())
  const requeued = useRef(new Set<string>())
  const finished = useRef(false)

  const words = wordsOfLesson(lesson)
  const repeat = lesson.id in state.lessons

  function finish() {
    const stars = wrongIds.current.size === 0 ? 3 : wrongIds.current.size <= 2 ? 2 : 1
    const accuracy = Math.round(((exercises.length - wrongIds.current.size) / exercises.length) * 100)
    setResult({ stars, accuracy, xp: repeat ? 2 : 10 + stars * 2 })
    setStage('done')
    window.scrollTo({ top: 0 })
  }

  function handleNext(correct: boolean) {
    const current = queue[pos]
    if (!current) return
    let extra = 0
    if (!correct) {
      wrongIds.current.add(current.id)
      if (!requeued.current.has(current.id)) {
        requeued.current.add(current.id)
        setQueue((items) => [...items, current])
        extra = 1
      }
    }
    if (pos + 1 >= queue.length + extra) {
      finish()
      return
    }
    setPos(pos + 1)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  useEffect(() => {
    window.scrollTo({ top: 0 })
  }, [stage])

  useEffect(() => {
    if (stage !== 'done' || !result || finished.current) return
    finished.current = true
    completeLesson(lesson, {
      stars: result.stars,
      correct: exercises.length - wrongIds.current.size,
      total: exercises.length,
      words: words.map((word) => ({ id: word.id, known: false })),
    })
  }, [stage, result, completeLesson, lesson, exercises.length, words])

  const streak = state.streak

  return (
    <div className="flex min-h-screen flex-col">
      <header className="sticky top-0 z-40 border-b border-line bg-paper/95 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-3xl items-center gap-4 px-4 sm:px-6">
          <button
            type="button"
            onClick={() => (stage === 'done' ? navigate('/path') : navigate(-1))}
            aria-label="Выйти из урока"
            className="grid h-9 w-9 shrink-0 place-items-center rounded-full text-muted transition hover:bg-ink/5 hover:text-ink"
          >
            <X size={20} strokeWidth={1.8} />
          </button>
          <div className="flex-1">
            <Progress
              value={stage === 'done' ? 1 : stage === 'run' ? pos : 0}
              max={stage === 'done' ? 1 : stage === 'run' ? queue.length : 1}
              className="h-1.5"
              barClassName="bg-ink"
            />
          </div>
          <span className="inline-flex items-center gap-1.5 text-[12.5px] text-muted">
            <Flame size={14} className="text-seal" />
            <span className="tabular-nums">{streak}</span>
          </span>
        </div>
      </header>

      {stage === 'intro' ? (
        <Intro entry={entry} onNext={() => setStage('explain')} />
      ) : stage === 'explain' ? (
        <Explain entry={entry} onStart={() => setStage('run')} />
      ) : stage === 'run' ? (
        <div className="mx-auto w-full max-w-2xl flex-1 px-5 pb-40 pt-8 sm:px-6 sm:pt-10">
          <Mascot text={runLine(queue[pos]?.kind, pos)} size={78} className="mb-6" />
          <div className="mb-7 flex items-baseline justify-between">
            <p className="eyebrow">
              {unit.ru} · урок {entry.number}
            </p>
            <p className="text-[12px] tabular-nums text-faint">
              {Math.min(pos + 1, queue.length)} / {queue.length}
            </p>
          </div>
          <ExerciseView
            key={`${queue[pos]?.id}-${pos}`}
            exercise={queue[pos]}
            onNext={handleNext}
            praise={praise}
          />
        </div>
      ) : (
        result && (
          <Summary
            entry={entry}
            result={result}
            repeat={repeat}
            accuracyNote={
              words.length > 0
                ? repeat
                  ? `${words.length} слов уже в вашем повторении`
                  : `${words.length} слов добавлено в повторение`
                : `${lesson.kind === 'hangul' ? lesson.letters.length : 0} букв в копилке`
            }
          />
        )
      )}
    </div>
  )
}

function Explain({ entry, onStart }: { entry: LessonEntry; onStart: () => void }) {
  const { lesson } = entry
  return (
    <>
      <div className="mx-auto w-full max-w-2xl flex-1 px-5 pb-40 pt-8 sm:px-6 sm:pt-12">
        <Mascot text={explainLine(lesson.id)} className="mb-7" />
        <p className="eyebrow">Шаг 2 · простое объяснение</p>
        <h1 className="mt-3 text-[28px] font-medium leading-tight sm:text-[32px]">{lesson.ru}</h1>
        <p className="mt-2 max-w-[52ch] text-[13.5px] leading-relaxed text-muted">
          Прочитай правило целиком, запоминать пока не нужно: упражнения дальше сами покажут, что отложилось.
        </p>

        {lesson.kind === 'words' ? (
          entry.unit.level === 'A0' || entry.unit.level === 'A1' ? (
            <section className="mt-6 space-y-3">
              {lesson.grammar.map((point, index) => (
                <RuleCard
                  key={point.pattern}
                  index={index}
                  seed={`${lesson.id}-${index}`}
                  why={point.why ?? point.ru}
                  heading={point.pattern}
                  detail={point.note}
                  korean
                  example={
                    point.examples[0]
                      ? { ko: point.examples[0].ko, text: point.examples[0].ru }
                      : undefined
                  }
                />
              ))}
            </section>
          ) : (
            <section className="mt-7">
              <div className="flex items-baseline justify-between border-b border-line pb-2">
                <p className="eyebrow">Правила урока</p>
                <span className="text-[12px] text-faint">{lesson.grammar.length}</span>
              </div>
              <div className="divide-y divide-line">
                {lesson.grammar.map((point) => (
                  <div key={point.pattern} className="py-5">
                    <p className="font-kr text-[17px] font-bold leading-snug">{point.pattern}</p>
                    <p className="mt-1.5 text-[14px] font-medium leading-snug">{point.ru}</p>
                    <p className="mt-1.5 text-[13px] leading-relaxed text-muted">{point.note}</p>
                    <div className="mt-3 space-y-2">
                      {point.examples.map((example) => (
                        <div key={example.ko} className="flex items-start gap-2">
                          <div className="min-w-0 flex-1">
                            <p className="font-kr text-[15.5px] leading-snug">{example.ko}</p>
                            <p className="mt-0.5 text-[11px] text-faint">{example.rom}</p>
                            <p className="mt-0.5 text-[12.5px] leading-snug text-muted">{example.ru}</p>
                          </div>
                          <AudioButton text={example.ko} />
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )
        ) : lesson.notes.length > 0 ? (
          <section className="mt-6 space-y-3">
            {lesson.notes.map((note, index) => (
              <RuleCard
                key={note.title}
                index={index}
                seed={`${lesson.id}-${index}`}
                why={note.why ?? note.title}
                heading={note.title}
                detail={note.text}
                example={note.example ? { ko: note.example } : undefined}
              />
            ))}
          </section>
        ) : null}
      </div>

      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-paper/95 pb-[env(safe-area-inset-bottom)] backdrop-blur">
        <div className="mx-auto flex max-w-2xl items-center justify-between gap-4 px-5 py-4 sm:px-6">
          <p className="text-[12.5px] text-muted">{lesson.minutes} мин · до 16 XP</p>
          <button type="button" className="btn btn-seal" onClick={onStart}>
            Начать упражнения <ArrowRight size={16} />
          </button>
        </div>
      </div>
    </>
  )
}

function RuleCard({
  index,
  seed,
  why,
  heading,
  detail,
  korean,
  example,
}: {
  index: number
  seed: string
  why: string
  heading: string
  detail: string
  korean?: boolean
  example?: { ko: string; text?: string }
}) {
  return (
    <div className="panel p-5">
      <p className="eyebrow">{whyLabel(index)}</p>
      <p className="mt-1.5 text-[14.5px] leading-snug">{why}</p>
      <p className={cn('mt-3 text-[16.5px] font-bold leading-snug', korean && 'font-kr')}>{heading}</p>
      <p className="mt-1 text-[13.5px] leading-relaxed text-muted">{detail}</p>
      {example ? (
        <div className="mt-3 flex items-start gap-2 border-t border-line pt-3">
          <div className="min-w-0 flex-1">
            <p className="font-kr text-[15.5px] leading-snug">{example.ko}</p>
            {example.text ? <p className="mt-0.5 text-[12.5px] leading-snug text-muted">{example.text}</p> : null}
          </div>
          {example.text ? <AudioButton text={example.ko} /> : null}
        </div>
      ) : null}
      <p className="mt-3 text-[12px] leading-relaxed text-seal">Попробуй: {practiceLine(seed)}</p>
    </div>
  )
}

function Intro({ entry, onNext }: { entry: LessonEntry; onNext: () => void }) {
  const { lesson } = entry
  return (
    <>
      <div className="mx-auto w-full max-w-2xl flex-1 px-5 pb-40 pt-8 sm:px-6 sm:pt-12">
        <Mascot text={introLine(lesson.id, lesson.ru)} className="mb-7" />
        <p className="eyebrow">
          Шаг 1 · перевод · {entry.unit.ru}, урок {entry.number} из {entry.unit.lessons.length}
        </p>
        <h1 className="mt-3 text-[30px] font-medium leading-tight sm:text-[34px]">{lesson.ru}</h1>
        <p className="mt-2 font-kr text-[19px] text-muted">{lesson.ko}</p>
        {lesson.id === 'u1l1' ? (
          <p className="mt-4 font-kr text-[19px] leading-snug">안녕하세요, {SPECIAL} 씨!</p>
        ) : null}
        <Hint>{lessonHint(lesson.id)}</Hint>

        {lesson.kind === 'words' ? (
          <>
            <div className="mt-8 flex items-baseline justify-between border-b border-line pb-2">
              <p className="eyebrow">Новые слова</p>
              <span className="text-[12px] text-faint">{lesson.vocab.length}</span>
            </div>
            <ul className="mt-1 divide-y divide-line">
              {lesson.vocab.map((word) => (
                <li key={word.ko} className="flex items-center gap-3 py-3">
                  <div className="min-w-0 flex-1">
                    <p className="font-kr text-[19px] leading-tight">{word.ko}</p>
                    <p className="mt-0.5 text-[11px] text-faint">{word.rom}</p>
                  </div>
                  <p className="max-w-[45%] text-right text-[13.5px] leading-snug text-muted">{word.ru}</p>
                  <AudioButton text={word.ko} />
                </li>
              ))}
            </ul>
          </>
        ) : (
          <>
            <p className="mt-8 eyebrow">Буквы урока</p>
            <div className="mt-3 grid grid-cols-3 gap-2 sm:grid-cols-4">
              {lesson.letters.map((letter) => (
                <button
                  key={`${letter.glyph}-${letter.example}`}
                  type="button"
                  onClick={() => speak(letter.example)}
                  className="panel p-3 text-center transition hover:border-line-strong"
                >
                  <p className="font-kr text-[27px] leading-none">{letter.glyph}</p>
                  <p className="mt-1.5 text-[11px] text-muted">{letter.rom}</p>
                  <p className="mt-1 text-[10.5px] text-faint">
                    {letter.example} · {letter.exampleRom}
                  </p>
                </button>
              ))}
            </div>
          </>
        )}

        {lesson.kind === 'words' ? (
          <section className="mt-4">
            <div className="flex items-baseline justify-between gap-3 border-b border-line pb-2">
              <p className="eyebrow">Диалог</p>
              <span className="max-w-[60%] text-right text-[12px] text-faint">{lesson.dialogue.scene}</span>
            </div>
            <div className="mt-1 divide-y divide-line">
              {lesson.dialogue.lines.map((line) => (
                <div key={`${line.speaker}-${line.ko}`} className="flex items-start gap-2 py-3">
                  <div className="min-w-0 flex-1">
                    <p className="text-[10px] uppercase tracking-[0.16em] text-seal">{line.speaker}</p>
                    <p className="mt-1 font-kr text-[16px] leading-snug">{line.ko}</p>
                    <p className="mt-0.5 text-[11px] text-faint">{line.rom}</p>
                    <p className="mt-0.5 text-[12.5px] leading-snug text-muted">{line.ru}</p>
                  </div>
                  <AudioButton text={line.ko} />
                </div>
              ))}
            </div>
          </section>
        ) : null}

        <p className="mt-8 text-[12.5px] leading-relaxed text-faint">
          Слушай и повторяй вслух. Сначала просто пойми, о чём речь: перевод стоит рядом с каждым словом и
          репликой. Упражнения будут после объяснения.
        </p>
      </div>

      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-paper/95 pb-[env(safe-area-inset-bottom)] backdrop-blur">
        <div className="mx-auto flex max-w-2xl items-center justify-between gap-4 px-5 py-4 sm:px-6">
          <p className="text-[12.5px] text-muted">
            {lesson.minutes} мин · до 16 XP
          </p>
          <button type="button" className="btn btn-seal" onClick={onNext}>
            Дальше: как это работает <ArrowRight size={16} />
          </button>
        </div>
      </div>
    </>
  )
}

function FeedbackBar({
  correct,
  note,
  onNext,
  praise,
}: {
  correct: boolean
  note?: string
  onNext: () => void
  praise: string
}) {
  return (
    <div
      className={cn(
        'fixed inset-x-0 bottom-0 z-30 border-t',
        correct ? 'border-pine/20 bg-pine-soft' : 'border-seal/20 bg-seal-soft',
      )}
    >
      <div className="mx-auto flex max-w-3xl items-center justify-between gap-3 px-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:gap-4 sm:px-5 sm:py-4">
        <div className="flex min-w-0 items-center gap-3">
          <span
            className={cn(
              'grid h-8 w-8 shrink-0 place-items-center rounded-full border',
              correct ? 'border-pine/25 bg-surface text-pine' : 'border-seal/25 bg-surface text-seal',
            )}
          >
            {correct ? <Check size={16} strokeWidth={2.4} /> : <X size={16} strokeWidth={2.4} />}
          </span>
          <div className="min-w-0">
            <p className={cn('text-[13.5px] font-medium', correct ? 'text-pine' : 'text-seal')}>
              {correct ? praise : 'Пока нет'}
            </p>
            <p className="line-clamp-2 text-[11.5px] leading-snug text-muted sm:text-[12px]">
              {note ?? (correct ? 'Продолжаем.' : 'Запомни правильный вариант.')}
            </p>
          </div>
        </div>
        <button type="button" className="btn btn-primary h-10 shrink-0 px-3 text-[13px] sm:h-11 sm:px-4 sm:text-[14px]" onClick={onNext}>
          Продолжить
          <span className="kbd hidden border-ink/20 bg-transparent text-paper/60 sm:inline-grid">↵</span>
        </button>
      </div>
    </div>
  )
}

function ExerciseView({
  exercise,
  onNext,
  praise,
}: {
  exercise: Exercise | undefined
  onNext: (correct: boolean) => void
  praise: string
}) {
  if (!exercise) return null
  switch (exercise.kind) {
    case 'choice':
      return <ChoiceExercise exercise={exercise} onNext={onNext} praise={praise} />
    case 'listen':
      return <ListenExercise exercise={exercise} onNext={onNext} praise={praise} />
    case 'order':
      return <OrderExercise exercise={exercise} onNext={onNext} praise={praise} />
    case 'blank':
      return <BlankExercise exercise={exercise} onNext={onNext} praise={praise} />
    case 'type':
      return <TypeExercise exercise={exercise} onNext={onNext} praise={praise} />
    case 'match':
      return <MatchExercise exercise={exercise} onNext={onNext} praise={praise} />
  }
}

function useAnswerKeys({
  enabled,
  optionCount,
  onPick,
  onEnter,
}: {
  enabled: boolean
  optionCount?: number
  onPick?: (index: number) => void
  onEnter: () => void
}) {
  useEffect(() => {
    function handle(event: KeyboardEvent) {
      const target = event.target as HTMLElement | null
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return
      if (event.key === 'Enter') {
        event.preventDefault()
        onEnter()
        return
      }
      if (enabled && onPick && optionCount && /^[1-9]$/.test(event.key)) {
        const index = Number(event.key) - 1
        if (index < optionCount) {
          event.preventDefault()
          onPick(index)
        }
      }
    }
    window.addEventListener('keydown', handle)
    return () => window.removeEventListener('keydown', handle)
  }, [enabled, onEnter, onPick, optionCount])
}

const optionClass = (state: 'idle' | 'picked' | 'correct' | 'wrong'): string =>
  cn(
    'flex w-full items-center gap-3 rounded-2xl border px-4 py-3.5 text-left transition',
    state === 'idle' && 'border-line bg-surface hover:border-line-strong',
    state === 'picked' && 'border-ink bg-paper',
    state === 'correct' && 'border-pine bg-pine-soft',
    state === 'wrong' && 'border-seal bg-seal-soft',
  )

function ChoiceExercise({
  exercise,
  onNext,
  praise,
}: {
  exercise: Extract<Exercise, { kind: 'choice' }>
  onNext: (correct: boolean) => void
  praise: string
}) {
  const [picked, setPicked] = useState<string | null>(null)
  const [checked, setChecked] = useState(false)
  const sent = useRef(false)
  const correct = picked === exercise.answer

  const next = () => {
    if (!sent.current) {
      sent.current = true
      onNext(correct)
    }
  }
  const enter = () => (checked ? next() : picked && setChecked(true))

  useAnswerKeys({
    enabled: !checked,
    optionCount: exercise.options.length,
    onPick: (index) => setPicked(exercise.options[index]),
    onEnter: enter,
  })

  return (
    <>
      <div className="text-center">
        <p className="eyebrow">{exercise.optionsKo ? 'Выбери корейское слово' : 'Выбери перевод'}</p>
        <div className="mt-5 flex items-center justify-center gap-3">
          <p className={cn('leading-tight', exercise.promptKo ? 'font-kr text-[38px] sm:text-[46px]' : 'text-[24px] font-medium')}>
            {exercise.prompt}
          </p>
          {exercise.promptKo ? <AudioButton text={exercise.prompt} /> : null}
        </div>
        {exercise.hint ? <p className="mt-2 text-[12px] text-faint">{exercise.hint}</p> : null}
      </div>

      <div className="mt-8 grid gap-2.5">
        {exercise.options.map((option, index) => {
          const state = checked
            ? option === exercise.answer
              ? 'correct'
              : option === picked
                ? 'wrong'
                : 'idle'
            : option === picked
              ? 'picked'
              : 'idle'
          return (
            <button
              key={option}
              type="button"
              onClick={() => !checked && setPicked(option)}
              className={optionClass(state)}
            >
              <span className="kbd">{index + 1}</span>
              <span className={cn('flex-1', exercise.optionsKo && 'font-kr text-[18px]')}>{option}</span>
              {checked && option === exercise.answer ? <Check size={16} className="text-pine" /> : null}
            </button>
          )
        })}
      </div>

      {!checked ? (
        <button type="button" disabled={!picked} onClick={() => setChecked(true)} className="btn btn-primary mt-7 w-full">
          Проверить
        </button>
      ) : (
        <FeedbackBar
          correct={correct}
          note={correct ? undefined : `Правильный ответ: ${exercise.answer}`}
          onNext={next}
          praise={praise}
        />
      )}
    </>
  )
}

function ListenExercise({
  exercise,
  onNext,
  praise,
}: {
  exercise: Extract<Exercise, { kind: 'listen' }>
  onNext: (correct: boolean) => void
  praise: string
}) {
  const [picked, setPicked] = useState<string | null>(null)
  const [checked, setChecked] = useState(false)
  const sent = useRef(false)
  const correct = picked === exercise.answer
  const [voice, setVoice] = useState(hasKoreanVoice)

  useEffect(() => watchVoices(() => setVoice(hasKoreanVoice())), [])

  const next = () => {
    if (!sent.current) {
      sent.current = true
      onNext(correct)
    }
  }
  const enter = () => (checked ? next() : picked && setChecked(true))

  useAnswerKeys({
    enabled: !checked,
    optionCount: exercise.options.length,
    onPick: (index) => setPicked(exercise.options[index]),
    onEnter: enter,
  })

  return (
    <>
      <div className="text-center">
        <p className="eyebrow">Слушай и выбери перевод</p>
        {voice ? (
          <>
            <button
              type="button"
              onClick={() => speak(exercise.audio)}
              className="mx-auto mt-7 grid h-24 w-24 place-items-center rounded-full border border-line-strong bg-surface text-ink transition hover:border-ink active:scale-[0.98]"
              aria-label="Прослушать ещё раз"
            >
              <Volume2 size={32} strokeWidth={1.5} />
            </button>
            <button
              type="button"
              onClick={() => speak(exercise.audio, 0.55)}
              className="mt-3 text-[12px] text-muted underline decoration-line-strong underline-offset-4 hover:text-ink"
            >
              Прослушать медленнее
            </button>
          </>
        ) : (
          <span className="mx-auto mt-7 grid h-24 w-24 place-items-center rounded-full border border-dashed border-line-strong text-faint">
            <Volume2 size={32} strokeWidth={1.5} />
          </span>
        )}
        {voice ? null : (
          <div className="mx-auto mt-4 max-w-sm rounded-xl border border-line bg-surface px-4 py-3 text-left">
            <p className="text-[10px] uppercase tracking-[0.16em] text-faint">Озвучка недоступна на устройстве</p>
            <p className="mt-1 font-kr text-[24px] leading-tight">{exercise.audio}</p>
            <p className="mt-1 text-[11.5px] leading-relaxed text-muted">
              Корейского голоса в системе нет, поэтому слово показано текстом — упражнение всё равно решается.
            </p>
          </div>
        )}
      </div>

      <div className="mt-8 grid gap-2.5">
        {exercise.options.map((option, index) => {
          const state = checked
            ? option === exercise.answer
              ? 'correct'
              : option === picked
                ? 'wrong'
                : 'idle'
            : option === picked
              ? 'picked'
              : 'idle'
          return (
            <button key={option} type="button" onClick={() => !checked && setPicked(option)} className={optionClass(state)}>
              <span className="kbd">{index + 1}</span>
              <span className="flex-1">{option}</span>
              {checked && option === exercise.answer ? <Check size={16} className="text-pine" /> : null}
            </button>
          )
        })}
      </div>

      {!checked ? (
        <button type="button" disabled={!picked} onClick={() => setChecked(true)} className="btn btn-primary mt-7 w-full">
          Проверить
        </button>
      ) : (
        <FeedbackBar
          correct={correct}
          note={correct ? `«${exercise.audio}»` : `Звучало «${exercise.audio}» — ${exercise.answer}`}
          onNext={next}
          praise={praise}
        />
      )}
    </>
  )
}

function TypeExercise({
  exercise,
  onNext,
  praise,
}: {
  exercise: Extract<Exercise, { kind: 'type' }>
  onNext: (correct: boolean) => void
  praise: string
}) {
  const [value, setValue] = useState('')
  const [checked, setChecked] = useState(false)
  const [gaveUp, setGaveUp] = useState(false)
  const sent = useRef(false)
  const correct = !gaveUp && answerMatches(exercise.answer, value, exercise.rom ? [exercise.rom] : [])

  const next = () => {
    if (!sent.current) {
      sent.current = true
      onNext(correct)
    }
  }

  useAnswerKeys({ enabled: false, onEnter: () => (checked ? next() : value.trim() && setChecked(true)) })

  return (
    <>
      <div className="text-center">
        <p className="eyebrow">{exercise.promptKo ? 'Переведите на русский' : 'Напишите по-корейски'}</p>
        <div className="mt-4 flex items-center justify-center gap-3">
          <p className={cn('leading-tight', exercise.promptKo ? 'font-kr text-[34px] sm:text-[42px]' : 'text-[22px] font-medium')}>
            {exercise.prompt}
          </p>
          {exercise.promptKo ? <AudioButton text={exercise.prompt} /> : null}
        </div>
      </div>

      <form
        className="mt-7"
        onSubmit={(event) => {
          event.preventDefault()
          if (!checked) setChecked(true)
        }}
      >
        <input
          className="input h-14 w-full text-center text-[17px]"
          value={value}
          onChange={(event) => setValue(event.target.value)}
          disabled={checked || gaveUp}
          placeholder={exercise.promptKo ? 'перевод по-русски' : '한국어 или romaja'}
          aria-label="Ответ"
          autoCapitalize="none"
          autoCorrect="off"
          autoComplete="off"
          spellCheck={false}
          enterKeyHint="done"
          lang={exercise.promptKo ? 'ru' : 'ko'}
        />
        {exercise.hint && !checked ? (
          <p className="mt-2 text-center text-[11.5px] leading-relaxed text-faint">{exercise.hint}</p>
        ) : null}

        {!checked ? (
          <div className="mt-5 flex flex-col gap-2">
            <button type="submit" disabled={!value.trim()} className="btn btn-primary w-full">
              Проверить
            </button>
            <button
              type="button"
              className="btn btn-ghost w-full"
              onClick={() => {
                setGaveUp(true)
                setChecked(true)
              }}
            >
              Не помню
            </button>
          </div>
        ) : null}
      </form>

      {checked ? (
        <FeedbackBar
          correct={correct}
          note={
            correct
              ? `«${exercise.answer}»`
              : `Правильно: ${exercise.answer}${exercise.rom ? ` (${exercise.rom})` : ''}`
          }
          onNext={next}
          praise={praise}
        />
      ) : null}
    </>
  )
}

function OrderExercise({
  exercise,
  onNext,
  praise,
}: {
  exercise: Extract<Exercise, { kind: 'order' }>
  onNext: (correct: boolean) => void
  praise: string
}) {
  const [bank] = useState(() => exercise.bank.map((token, index) => ({ token, key: `${index}-${token}` })))
  const [picked, setPicked] = useState<string[]>([])
  const [checked, setChecked] = useState(false)
  const sent = useRef(false)
  const sentence = picked.map((key) => bank.find((item) => item.key === key)?.token ?? '')
  const correct = sentence.join(' ') === exercise.answer.join(' ')

  const next = () => {
    if (!sent.current) {
      sent.current = true
      onNext(correct)
    }
  }
  const enter = () => (checked ? next() : picked.length === exercise.answer.length && setChecked(true))
  useAnswerKeys({ enabled: false, onEnter: enter })

  return (
    <>
      <p className="eyebrow">Соберите корейское предложение</p>
      <p className="mt-3 text-[19px] font-medium leading-snug">{exercise.prompt}</p>

      <div
        className={cn(
          'mt-6 flex min-h-[92px] flex-wrap content-start gap-2 rounded-2xl border border-dashed p-3',
          checked ? (correct ? 'border-pine/40 bg-pine-soft/60' : 'border-seal/40 bg-seal-soft/60') : 'border-line-strong bg-surface/50',
        )}
      >
        {picked.length === 0 ? (
          <span className="self-center px-1 text-[12.5px] text-faint">Нажимай на слова ниже</span>
        ) : (
          picked.map((key) => {
            const token = bank.find((item) => item.key === key)?.token ?? ''
            return (
              <button
                key={`${key}-p`}
                type="button"
                disabled={checked}
                onClick={() => setPicked((items) => items.filter((item) => item !== key))}
                className="rounded-xl border border-line bg-surface px-3 py-1.5 font-kr text-[17px] transition hover:border-ink"
              >
                {token}
              </button>
            )
          })
        )}
      </div>

      <div className="mt-5 flex flex-wrap gap-2">
        {bank.map((item) => {
          const used = picked.includes(item.key)
          return (
            <button
              key={item.key}
              type="button"
              disabled={used || checked}
              onClick={() => setPicked((items) => [...items, item.key])}
              className={cn(
                'rounded-xl border px-3 py-1.5 font-kr text-[17px] transition',
                used ? 'border-dashed border-line text-faint/40' : 'border-line bg-surface hover:border-ink',
              )}
            >
              {item.token}
            </button>
          )
        })}
      </div>

      {!checked ? (
        <button
          type="button"
          disabled={picked.length !== exercise.answer.length}
          onClick={() => setChecked(true)}
          className="btn btn-primary mt-8 w-full"
        >
          Проверить
        </button>
      ) : (
        <FeedbackBar
          correct={correct}
          note={correct ? exercise.translation : `Правильно: ${exercise.answer.join(' ')}`}
          onNext={next}
          praise={praise}
        />
      )}
    </>
  )
}

function BlankExercise({
  exercise,
  onNext,
  praise,
}: {
  exercise: Extract<Exercise, { kind: 'blank' }>
  onNext: (correct: boolean) => void
  praise: string
}) {
  const [picked, setPicked] = useState<string | null>(null)
  const [checked, setChecked] = useState(false)
  const sent = useRef(false)
  const correct = picked === exercise.answer

  const next = () => {
    if (!sent.current) {
      sent.current = true
      onNext(correct)
    }
  }
  const enter = () => (checked ? next() : picked && setChecked(true))
  useAnswerKeys({
    enabled: !checked,
    optionCount: exercise.options.length,
    onPick: (index) => setPicked(exercise.options[index]),
    onEnter: enter,
  })

  return (
    <>
      <p className="eyebrow">Вставьте пропущенную частицу</p>
      <div className="mt-5 flex flex-wrap items-baseline gap-x-1.5 gap-y-2 font-kr text-[26px] leading-relaxed sm:text-[30px]">
        {exercise.sentence.map((token, index) =>
          token === '___' ? (
            <span
              key={index}
              className={cn(
                'inline-block min-w-[54px] border-b-2 px-2 text-center',
                checked
                  ? correct
                    ? 'border-pine text-pine'
                    : 'border-seal text-seal'
                  : 'border-line-strong text-faint',
              )}
            >
              {checked ? exercise.answer : picked ?? '···'}
            </span>
          ) : (
            <span key={index}>{token}</span>
          ),
        )}
      </div>
      <p className="mt-3 text-[13px] text-muted">{exercise.translation}</p>

      <div className="mt-8 flex flex-wrap gap-2">
        {exercise.options.map((option) => (
          <button
            key={option}
            type="button"
            disabled={checked}
            onClick={() => setPicked(option)}
            className={cn(
              'min-w-[64px] rounded-xl border px-4 py-2 font-kr text-[19px] transition',
              picked === option ? 'border-ink bg-paper' : 'border-line bg-surface hover:border-line-strong',
              checked && option === exercise.answer && 'border-pine bg-pine-soft',
              checked && picked === option && option !== exercise.answer && 'border-seal bg-seal-soft',
            )}
          >
            {option}
          </button>
        ))}
      </div>

      {!checked ? (
        <button type="button" disabled={!picked} onClick={() => setChecked(true)} className="btn btn-primary mt-8 w-full">
          Проверить
        </button>
      ) : (
        <FeedbackBar
          correct={correct}
          note={correct ? undefined : `Нужна частица ${exercise.answer}`}
          onNext={next}
          praise={praise}
        />
      )}
    </>
  )
}

function MatchExercise({
  exercise,
  onNext,
  praise,
}: {
  exercise: Extract<Exercise, { kind: 'match' }>
  onNext: (correct: boolean) => void
  praise: string
}) {
  const [right] = useState(() => [...exercise.pairs].sort(() => Math.random() - 0.5))
  const [selected, setSelected] = useState<string | null>(null)
  const [matched, setMatched] = useState<string[]>([])
  const [flash, setFlash] = useState<string | null>(null)
  const sent = useRef(false)
  const complete = matched.length === exercise.pairs.length

  const next = () => {
    if (!sent.current) {
      sent.current = true
      onNext(true)
    }
  }
  useAnswerKeys({ enabled: false, onEnter: () => complete && next() })

  function pickRight(ru: string) {
    if (!selected || matched.includes(selected)) return
    const pair = exercise.pairs.find((item) => item.ru === ru)
    if (pair?.ko === selected) {
      setMatched((items) => [...items, selected])
      setSelected(null)
      setFlash(null)
    } else {
      setFlash(ru)
      window.setTimeout(() => setFlash(null), 450)
    }
  }

  return (
    <>
      <p className="eyebrow">Соедините слово и перевод</p>
      <p className="mt-2 text-[13px] text-muted">Сначала корейское слово, затем его значение.</p>

      <div className="mt-6 grid grid-cols-2 gap-2.5">
        <div className="space-y-2.5">
          {exercise.pairs.map((pair) => {
            const done = matched.includes(pair.ko)
            return (
              <button
                key={pair.ko}
                type="button"
                disabled={done}
                onClick={() => setSelected(pair.ko)}
                className={cn(
                  'w-full rounded-xl border px-3 py-3 text-left font-kr text-[17px] transition',
                  done && 'border-pine bg-pine-soft text-pine',
                  !done && selected === pair.ko && 'border-seal bg-seal-soft',
                  !done && selected !== pair.ko && 'border-line bg-surface hover:border-line-strong',
                )}
              >
                {pair.ko}
              </button>
            )
          })}
        </div>
        <div className="space-y-2.5">
          {right.map((pair) => {
            const done = matched.includes(pair.ko)
            return (
              <button
                key={pair.ru}
                type="button"
                disabled={done}
                onClick={() => pickRight(pair.ru)}
                className={cn(
                  'w-full rounded-xl border px-3 py-3 text-left text-[13px] leading-snug transition',
                  done && 'border-pine/30 bg-pine-soft/50 text-faint',
                  !done && flash === pair.ru && 'border-seal bg-seal-soft',
                  !done && flash !== pair.ru && 'border-line bg-surface hover:border-line-strong',
                )}
              >
                {pair.ru}
              </button>
            )
          })}
        </div>
      </div>

      {matched.length > 0 && !complete ? (
        <p className="mt-5 text-[12px] text-faint">{matched.length} из {exercise.pairs.length} пар найдено</p>
      ) : null}

      {complete ? (
        <FeedbackBar correct note="Все пары найдены." onNext={next} praise={praise} />
      ) : (
        <p className="mt-8 flex items-center gap-2 text-[12px] text-faint">
          <Lock size={13} /> Найдите все пары, чтобы продолжить
        </p>
      )}
    </>
  )
}

function Summary({
  entry,
  result,
  accuracyNote,
  repeat,
}: {
  entry: LessonEntry
  result: Result
  accuracyNote: string
  repeat: boolean
}) {
  const next = LESSONS[entry.index + 1]
  return (
    <div className="mx-auto flex w-full max-w-lg flex-1 flex-col items-center px-5 pb-16 pt-10 text-center">
      <Mascot text={doneLine(result.stars, entry.lesson.id)} className="mb-7 w-full max-w-sm" />
      <Stars count={result.stars} size={26} />
      <p className="mt-6 eyebrow">Урок пройден</p>
      <h1 className="mt-3 font-kr text-[34px] font-bold leading-tight">{entry.lesson.ko}</h1>
      <p className="mt-2 text-[14.5px] text-muted">{entry.lesson.ru}</p>

      <div className="mt-8 grid w-full grid-cols-3 divide-x divide-line rounded-2xl border border-line bg-surface">
        <div className="px-3 py-4">
          <p className="text-[21px] font-medium tabular-nums leading-none">{result.accuracy}%</p>
          <p className="mt-1.5 text-[10.5px] text-faint">точность</p>
        </div>
        <div className="px-3 py-4">
          <p className="text-[21px] font-medium tabular-nums leading-none">+{result.xp}</p>
          <p className="mt-1.5 text-[10.5px] text-faint">XP</p>
        </div>
        <div className="px-3 py-4">
          <p className="text-[21px] font-medium tabular-nums leading-none">{result.stars}</p>
          <p className="mt-1.5 text-[10.5px] text-faint">звезды</p>
        </div>
      </div>

      <p className="mt-4 text-[12.5px] text-faint">{accuracyNote}</p>

      <div className="mt-9 flex w-full flex-col gap-2.5">
        {next ? (
          <Link to={`/lesson/${next.lesson.id}`} className="btn btn-seal w-full">
            Следующий урок: {next.lesson.ko} <ArrowRight size={16} />
          </Link>
        ) : (
          <Link to="/review" className="btn btn-seal w-full">
            Курс пройден — перейти к повторению <ArrowRight size={16} />
          </Link>
        )}
        <Link to="/path" className="btn btn-outline w-full">
          К курсу
        </Link>
      </div>

      <p className="mt-6 max-w-[38ch] text-[12px] leading-relaxed text-faint">
        {repeat
          ? 'Повторение урока: +2 XP за практику. Расписание слов не сдвинулось.'
          : 'Слова и грамматика из урока отправлены в повторение. Они вернутся завтра — это и есть главный секрет.'}
      </p>
    </div>
  )
}
