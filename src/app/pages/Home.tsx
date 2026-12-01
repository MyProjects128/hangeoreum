import { ArrowRight, RotateCw } from 'lucide-react'
import { Link } from 'react-router'

import { TOTAL_LESSONS, WORDS, nextLessonAfter } from '../../data/course'
import { formatLongDate, plural, todayKey, weeklyXp } from '../../lib/format'
import { leechIds } from '../../lib/srs'
import { useLearner } from '../../lib/store'
import { cn } from '../lib/cx'
import { pageHint } from '../../shared/hints'
import { SPECIAL } from '../../shared/types'
import { AudioButton, DailyRing, Hint, LevelChip } from '../components/ui'

export function Home() {
  const { state, todayXP, due, dueGrammar } = useLearner()
  const next = nextLessonAfter(state.lessons)
  const unit = next.unit
  const doneInUnit = unit.lessons.filter((lesson) => lesson.id in state.lessons).length
  const finished = Object.keys(state.lessons).length === TOTAL_LESSONS
  const wordsLearned = Object.keys(state.words).length
  const week = weeklyXp(state)
  const reviewCount = due.length + dueGrammar.length
  const leechCount = leechIds(state.words).length + leechIds(state.grammar).length
  const wordOfDay = WORDS[Math.floor(Date.now() / 86_400_000) % WORDS.length]

  const meta =
    next.lesson.kind === 'words'
      ? `${next.lesson.vocab.length} слов · ${next.lesson.minutes} мин · до 16 XP`
      : `${next.lesson.letters.length} букв · ${next.lesson.minutes} мин · до 16 XP`

  return (
    <div>
      <div className="flex flex-wrap items-start justify-between gap-8">
        <div>
          <p className="eyebrow">{formatLongDate()}</p>
          <h1 className="mt-3 max-w-[18ch] text-[32px] font-medium leading-[1.08] sm:text-[40px]">
            Создано для {SPECIAL}
          </h1>
          <p className="mt-3 max-w-[52ch] text-[14.5px] leading-relaxed text-muted">
            От 한글 до уверенной беседы. Короткие уроки, живые диалоги и повторение, которое не даёт забыть.
          </p>
          <Hint>{pageHint('home')}</Hint>
        </div>
        <blockquote className="hidden max-w-[250px] border-l border-line-strong pl-5 lg:block">
          <p className="font-kr text-[17px] leading-relaxed">천 리 길도 한 걸음부터.</p>
          <p className="mt-2 text-[12px] leading-relaxed text-faint">
            «Даже путь в тысячу ли начинается с одного шага».
          </p>
        </blockquote>
      </div>

      <div className="mt-9 grid gap-5 lg:grid-cols-[1.55fr_1fr]">
        <div className="space-y-5">
          <section className="panel overflow-hidden">
            <div className="grid md:grid-cols-[1.25fr_1fr]">
              <div className="p-6 sm:p-8">
                <div className="flex flex-wrap items-center gap-2.5">
                  <span className="eyebrow">
                    Раздел {unit.number} · {unit.ru}
                  </span>
                  <LevelChip level={unit.level} />
                </div>
                <h2 className="mt-4 font-kr text-[30px] font-bold leading-tight sm:text-[34px]">
                  {next.lesson.ko}
                </h2>
                <p className="mt-1.5 text-[14px] text-muted">{next.lesson.ru}</p>
                <p className="mt-4 text-[12.5px] text-faint">{meta}</p>
                <Link to={`/lesson/${next.lesson.id}`} className="btn btn-seal mt-6">
                  {finished ? 'Повторить последний урок' : doneInUnit === 0 && next.number === 1 ? 'Начать курс' : 'Продолжить'}
                  <ArrowRight size={16} strokeWidth={2} />
                </Link>
                <p className="mt-4 text-[12px] text-faint">
                  Урок {next.number} из {unit.lessons.length} · пройдено {doneInUnit}
                </p>
              </div>

              <div className="border-t border-line bg-paper/45 p-6 md:border-l md:border-t-0">
                <p className="eyebrow">В этом разделе</p>
                <ul className="mt-4 space-y-3.5">
                  {unit.lessons.map((lesson) => {
                    const done = lesson.id in state.lessons
                    const current = lesson.id === next.lesson.id
                    return (
                      <li key={lesson.id} className="flex items-start gap-3">
                        <span
                          className={cn(
                            'mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full border text-[10px]',
                            done
                              ? 'border-pine bg-pine text-paper'
                              : current
                                ? 'border-seal text-seal'
                                : 'border-line-strong text-faint',
                          )}
                        >
                          {done ? '✓' : ''}
                        </span>
                        <div className="min-w-0">
                          <p className={cn('font-kr text-[14px] leading-snug', !done && !current && 'text-muted')}>
                            {lesson.ko}
                          </p>
                          <p className="truncate text-[11.5px] text-faint">{lesson.ru}</p>
                        </div>
                        {current ? <span className="ml-auto shrink-0 text-[10px] uppercase tracking-[0.14em] text-seal">сейчас</span> : null}
                      </li>
                    )
                  })}
                </ul>
              </div>
            </div>
          </section>

          <div className="grid grid-cols-3 divide-x divide-line rounded-[20px] border border-line bg-surface/70">
            {[
              { label: 'дней подряд', value: state.streak },
              { label: 'слов в памяти', value: wordsLearned },
              { label: 'уроков пройдено', value: Object.keys(state.lessons).length },
            ].map((item) => (
              <div key={item.label} className="px-4 py-4 text-center sm:px-5">
                <p className="text-[22px] font-medium tabular-nums leading-none">{item.value}</p>
                <p className="mt-1.5 text-[10.5px] leading-tight text-faint">{item.label}</p>
              </div>
            ))}
          </div>

          <section className="panel flex items-center gap-4 p-5 sm:p-6">
            <div className="min-w-0 flex-1">
              <p className="eyebrow">Слово дня</p>
              <div className="mt-2 flex flex-wrap items-baseline gap-x-3 gap-y-1">
                <p className="font-kr text-[26px] leading-none">{wordOfDay.ko}</p>
                <p className="text-[11.5px] tracking-wide text-faint">{wordOfDay.rom}</p>
              </div>
              <p className="mt-2 text-[13.5px] text-muted">{wordOfDay.ru}</p>
            </div>
            <AudioButton text={wordOfDay.ko} />
          </section>
        </div>

        <div className="space-y-5">
          <section className="panel p-6">
            <div className="flex items-start justify-between">
              <div>
                <p className="eyebrow">Дневная цель</p>
                <p className="mt-2 text-[13px] text-muted">
                  {todayXP >= state.goal ? 'Цель закрыта. Отличная работа.' : `Ещё ${state.goal - todayXP} XP до цели.`}
                </p>
              </div>
              <Link to="/profile" className="text-[11.5px] text-faint underline decoration-line-strong underline-offset-4 hover:text-ink">
                изменить
              </Link>
            </div>
            <div className="mt-5 flex items-center gap-5">
              <DailyRing value={todayXP} goal={state.goal} />
              <div className="text-[12.5px] leading-relaxed text-muted">
                <p>
                  {state.days[todayKey()]?.lessons ?? 0}{' '}
                  {plural(state.days[todayKey()]?.lessons ?? 0, ['урок', 'урока', 'уроков'])} сегодня
                </p>
                <p className="mt-1">{week} XP за неделю</p>
                <p className="mt-1 text-faint">Повторение тоже считается</p>
              </div>
            </div>
          </section>

          <section className="panel p-6">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="eyebrow">Повторение</p>
                <p className="mt-2 text-[32px] font-medium leading-none tabular-nums">{reviewCount}</p>
                <p className="mt-1 text-[12.5px] text-muted">
                  {reviewCount > 0
                    ? `${plural(reviewCount, ['карточка', 'карточки', 'карточек'])} ждут сегодня`
                    : 'На сегодня всё чисто'}
                </p>
              </div>
              <RotateCw size={18} strokeWidth={1.6} className="mt-1 text-faint" />
            </div>
            <Link
              to="/review"
              className={cn('btn mt-5 w-full', reviewCount > 0 ? 'btn-primary' : 'btn-outline')}
            >
              {reviewCount > 0 ? 'Повторить' : 'Как работает повторение'}
              <ArrowRight size={15} />
            </Link>
            {leechCount > 0 ? (
              <Link
                to="/review?weak=1"
                className="mt-3 inline-block text-[11.5px] text-seal underline decoration-seal/30 underline-offset-4"
              >
                {leechCount} {plural(leechCount, ['трудная карточка', 'трудные карточки', 'трудных карточек'])}
              </Link>
            ) : (
              <p className="mt-3 text-[11.5px] leading-relaxed text-faint">
                Слова и грамматика возвращаются тогда, когда ты уже начинаешь их забывать.
              </p>
            )}
          </section>

          <section className="panel p-6">
            <p className="eyebrow">Лига недели</p>
            <div className="mt-2 flex items-end justify-between">
              <p className="text-[26px] font-medium leading-none tabular-nums">{week} XP</p>
              <Link to="/leagues" className="text-[12.5px] text-seal underline decoration-seal/30 underline-offset-4">
                таблица
              </Link>
            </div>
            <p className="mt-3 text-[11.5px] leading-relaxed text-faint">
              {week === 0 ? 'Неделя только началась — заработай первые XP.' : 'Каждый понедельник счёт начинается заново.'}
            </p>
          </section>
        </div>
      </div>
    </div>
  )
}
