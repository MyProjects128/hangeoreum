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
