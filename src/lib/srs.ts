import type { Rating, WordState } from '../shared/types'
import type { CourseWord } from '../data/course'

const DAY_MS = 86_400_000
const AGAIN_MS = 10 * 60 * 1000

export function schedule(state: WordState | undefined, rating: Rating, now = Date.now()): WordState {
  const base: WordState = state ?? { due: now, interval: 0, ease: 2.3, reps: 0, lapses: 0 }
  let { interval, ease, reps, lapses } = base

  if (rating === 'again') {
    lapses += 1
    reps = 0
    interval = 0
  } else {
    reps += 1
    if (rating === 'hard') {
      ease = Math.max(1.6, ease - 0.15)
      interval = interval === 0 ? 1 : Math.round(interval * 1.25)
    } else if (rating === 'good') {
      interval = interval === 0 ? 1 : Math.max(1, Math.round(interval * ease))
    } else {
      ease = Math.min(3.1, ease + 0.12)
      interval = interval === 0 ? 3 : Math.round(interval * ease * 1.3)
    }
  }

  interval = Math.min(interval, 240)
  const due = rating === 'again' ? now + AGAIN_MS : now + interval * DAY_MS
  return { due, interval, ease, reps, lapses }
}

export function previewInterval(state: WordState | undefined, rating: Rating, now = Date.now()): number {
  return schedule(state, rating, now).due - now
}

/** First schedule right after a lesson. Words marked «знаю» wait longer. */
export function firstSchedule(known: boolean, now = Date.now()): WordState {
  return {
    due: now + (known ? 4 : 1) * DAY_MS,
    interval: known ? 4 : 1,
    ease: known ? 2.6 : 2.3,
    reps: 1,
    lapses: 0,
  }
}

export function dueWords(words: Record<string, WordState>, all: CourseWord[], now = Date.now()): CourseWord[] {
  return all
    .filter((word) => {
      const state = words[word.id]
      return state && state.due <= now && state.reps > 0
    })
    .sort((a, b) => (words[a.id]?.due ?? 0) - (words[b.id]?.due ?? 0))
}

export function newWords(words: Record<string, WordState>, all: CourseWord[]): CourseWord[] {
  return all.filter((word) => !words[word.id])
}

export interface Forecast {
  today: number
  tomorrow: number
  week: number
}

/** Counts scheduled cards: due now, next 24 hours, next seven days. */
export function forecast(states: Record<string, WordState>, now = Date.now()): Forecast {
  let today = 0
  let tomorrow = 0
  let week = 0
  for (const state of Object.values(states)) {
    if (state.reps <= 0) continue
    if (state.due <= now) today += 1
    else if (state.due <= now + DAY_MS) tomorrow += 1
    if (state.due <= now + 7 * DAY_MS) week += 1
  }
  return { today, tomorrow, week }
}

/** Upcoming cards in schedule order — for «повторить заранее». */
export function aheadIds(states: Record<string, WordState>, limit = 10, now = Date.now()): string[] {
  return Object.entries(states)
    .filter(([, state]) => state.reps > 0 && state.due > now)
    .sort((a, b) => a[1].due - b[1].due)
    .slice(0, limit)
    .map(([id]) => id)
}

/** Words that keep coming back — shown as «трудные». */
export function leechIds(states: Record<string, WordState>, minLapses = 3): string[] {
  return Object.entries(states)
    .filter(([, state]) => state.lapses >= minLapses)
    .sort((a, b) => b[1].lapses - a[1].lapses)
    .map(([id]) => id)
}
