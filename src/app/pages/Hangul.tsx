import { ArrowRight, RotateCcw } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router'

import {
  BATCHIM,
  COMPOUND_VOWELS,
  CONSONANTS,
  DOUBLE_CONSONANTS,
  HANGUL_GROUPS,
  READING_RULES,
  VOWELS,
} from '../../data/hangul'
import { HANGUL_UNIT } from '../../data/course'
import { speak } from '../../lib/speech'
import { pageHint } from '../../shared/hints'
import { useLearner } from '../../lib/store'
import type { Letter } from '../../shared/types'
import { cn } from '../lib/cx'
import { Hint, Progress } from '../components/ui'

const POOL = [...CONSONANTS, ...VOWELS, ...COMPOUND_VOWELS, ...DOUBLE_CONSONANTS, ...BATCHIM]

interface Question {
  letter: Letter
  options: string[]
  answer: string
}

function makeQuestion(): Question {
  const letter = POOL[Math.floor(Math.random() * POOL.length)]
  const others = [...new Set(POOL.filter((item) => item.rom !== letter.rom).map((item) => item.rom))]
    .sort(() => Math.random() - 0.5)
    .slice(0, 3)
  return {
    letter,
    options: [...others, letter.rom].sort(() => Math.random() - 0.5),
    answer: letter.rom,
  }
}

export function Hangul() {
  const { state } = useLearner()
  const [questions, setQuestions] = useState<Question[]>([])
  const [index, setIndex] = useState(0)
  const [score, setScore] = useState(0)
  const [picked, setPicked] = useState<string | null>(null)
  const [drill, setDrill] = useState<'idle' | 'play' | 'done'>('idle')

  const completed = HANGUL_UNIT.lessons.filter((lesson) => lesson.id in state.lessons).length

  function start() {
    setQuestions(Array.from({ length: 8 }, makeQuestion))
    setIndex(0)
    setScore(0)
    setPicked(null)
    setDrill('play')
  }

  function pick(option: string) {
    if (picked) return
    setPicked(option)
    if (option === questions[index].answer) setScore((value) => value + 1)
  }

  function next() {
    if (index + 1 >= questions.length) {
      setDrill('done')
      return
    }
    setIndex((value) => value + 1)
    setPicked(null)
  }

  const question = questions[index]

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-6">
        <div>
          <p className="eyebrow">Хангыль</p>
          <h1 className="mt-3 text-[32px] font-medium leading-tight sm:text-[38px]">Читать — с первого вечера</h1>
          <Hint>{pageHint('hangul')}</Hint>
          <p className="mt-3 max-w-[58ch] text-[14px] leading-relaxed text-muted">
            Корейская письменность складывается из простых форм. Выучите 24 базовые буквы — и сможете читать
            вывески, меню и имена. Звук подскажет голос системы.
          </p>
        </div>
        <div className="min-w-[180px]">
          <div className="flex justify-between text-[12px] text-muted">
            <span>уроки алфавита</span>
            <span className="tabular-nums">{completed} / 4</span>
          </div>
          <Progress value={completed} max={4} className="mt-2 h-1" />
          <Link to="/lesson/u0l1" className="btn btn-outline btn-sm mt-3 w-full">
            {completed ? 'Повторить алфавит' : 'Начать с гласных'}
          </Link>
        </div>
      </div>

      <section className="panel mt-9 overflow-hidden">
        <div className="grid md:grid-cols-[1fr_1.1fr]">
          <div className="border-b border-line p-6 sm:p-8 md:border-b-0 md:border-r">
            <p className="eyebrow">Тренажёр</p>
            {drill === 'idle' ? (
              <>
                <h2 className="mt-3 text-[22px] font-medium">Проверь себя</h2>
                <p className="mt-2 max-w-[38ch] text-[13px] leading-relaxed text-muted">
                  Восемь случайных букв. Выбери звук — и запомни форму. Без таймера и давления.
                </p>
                <button type="button" className="btn btn-primary mt-5" onClick={start}>
                  Начать проверку <ArrowRight size={15} />
                </button>
              </>
            ) : drill === 'play' && question ? (
              <>
                <div className="flex items-center justify-between">
                  <p className="text-[12px] text-faint">
                    {index + 1} / {questions.length}
                  </p>
                  <p className="text-[12px] tabular-nums text-muted">{score} верно</p>
                </div>
                <div className="mt-5 text-center">
                  <p className="font-kr text-[64px] leading-none">{question.letter.glyph}</p>
                  <button
                    type="button"
                    className="mt-3 text-[11.5px] text-faint underline decoration-line-strong underline-offset-4 hover:text-ink"
                    onClick={() => speak(question.letter.example)}
                  >
                    послушать «{question.letter.example}»
                  </button>
                </div>
                <div className="mt-6 grid grid-cols-2 gap-2">
                  {question.options.map((option) => {
                    const state = picked
                      ? option === question.answer
                        ? 'correct'
                        : option === picked
                          ? 'wrong'
                          : 'idle'
                      : 'idle'
                    return (
                      <button
                        key={option}
                        type="button"
                        onClick={() => pick(option)}
                        className={cn(
                          'rounded-xl border px-3 py-2.5 text-[13px] transition',
                          state === 'idle' && 'border-line bg-surface hover:border-line-strong',
                          state === 'correct' && 'border-pine bg-pine-soft text-pine',
                          state === 'wrong' && 'border-seal bg-seal-soft text-seal',
                        )}
                      >
                        {option}
                      </button>
                    )
                  })}
                </div>
                {picked ? (
                  <button type="button" className="btn btn-primary btn-sm mt-4 w-full" onClick={next}>
                    {index + 1 >= questions.length ? 'Результат' : 'Дальше'}
                  </button>
                ) : null}
              </>
            ) : (
              <div className="text-center">
                <p className="mt-6 font-kr text-[32px]">잘했어요</p>
                <p className="mt-2 text-[14px] text-muted">
                  {score} из {questions.length} верно
                </p>
                <button type="button" className="btn btn-outline mt-5" onClick={start}>
                  <RotateCcw size={14} /> Ещё раз
                </button>
              </div>
            )}
          </div>

          <div className="bg-paper/40 p-6 sm:p-8">
            <p className="eyebrow">Как устроен слог</p>
            <p className="mt-3 font-kr text-[24px] leading-snug">한 + 국 = 한국</p>
            <p className="mt-2 text-[13px] leading-relaxed text-muted">
              Согласная + гласная + (необязательная) конечная. Читаем блоками, а не по одной букве.
            </p>
            <div className="mt-5 grid grid-cols-3 gap-2 text-center">
              {['가', '한', '강'].map((syllable, index) => (
                <button
                  key={syllable}
                  type="button"
                  onClick={() => speak(syllable)}
                  className="rounded-xl border border-line bg-surface py-3 transition hover:border-ink"
                >
                  <p className="font-kr text-[26px] leading-none">{syllable}</p>
                  <p className="mt-1.5 text-[10.5px] text-faint">
                    {index === 0 ? 'га' : index === 1 ? 'хан' : 'кан'}
                  </p>
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      <div className="mt-12 space-y-10">
        {HANGUL_GROUPS.map((group) => (
          <section key={group.id}>
            <div className="flex items-baseline justify-between border-b border-line pb-2">
              <div className="flex items-baseline gap-3">
                <h2 className="font-kr text-[21px] font-bold">{group.ko}</h2>
                <p className="text-[12.5px] text-muted">{group.ru}</p>
              </div>
              <span className="text-[11px] text-faint">{group.hint}</span>
            </div>
            <div className="mt-3 grid grid-cols-3 gap-2 sm:grid-cols-5 lg:grid-cols-7">
              {group.letters.map((letter) => (
                <button
                  key={`${group.id}-${letter.glyph}-${letter.example}`}
                  type="button"
                  onClick={() => speak(letter.example)}
                  className="group rounded-xl border border-line bg-surface px-2 py-3 text-center transition hover:-translate-y-0.5 hover:border-ink"
                  title={letter.tip}
                >
                  <p className="font-kr text-[28px] leading-none">{letter.glyph}</p>
                  <p className="mt-2 text-[11px] text-muted">{letter.rom}</p>
                  <p className="mt-0.5 text-[10px] text-faint">
                    {letter.example} · {letter.exampleRom}
                  </p>
                </button>
              ))}
            </div>
          </section>
        ))}
      </div>

      <section className="mt-12">
        <h2 className="text-[20px] font-medium">Четыре правила чтения</h2>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          {READING_RULES.map((rule, index) => (
            <div key={rule.title} className="rounded-2xl border border-line bg-surface/60 p-5">
              <p className="text-[10px] tracking-[0.18em] text-faint">0{index + 1}</p>
              <p className="mt-2 text-[14px] font-medium">{rule.title}</p>
              <p className="mt-1.5 text-[12.5px] leading-relaxed text-muted">{rule.text}</p>
            </div>
          ))}
        </div>
      </section>

      <div className="mt-10 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-line bg-surface px-5 py-4">
        <p className="text-[13px] text-muted">Хотите закрепить алфавит упражнениями?</p>
        <Link to="/path" className="btn btn-outline btn-sm">
          Четыре урока 한글 <ArrowRight size={14} />
        </Link>
      </div>
    </div>
  )
}
