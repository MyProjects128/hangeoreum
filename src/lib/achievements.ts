import { LESSONS, TOTAL_LESSONS, TOTAL_WORDS } from '../data/course'
import type { LearnerState } from '../shared/types'
import { countStreak, strengthOf } from './format'

export interface Achievement {
  id: string
  title: string
  note: string
  value: number
  target: number
  done: boolean
}

export function achievements(state: LearnerState): Achievement[] {
  const completed = Object.keys(state.lessons).length
  const strong = Object.values(state.words).filter((word) => strengthOf(word) === 'strong').length
  const perfect = Object.values(state.lessons).filter((lesson) => lesson.stars === 3).length
  const streak = Math.max(state.streak, countStreak(state.days))
  const unitsDone = new Set(
    LESSONS.filter((entry) => entry.lesson.id in state.lessons).map((entry) => entry.unit.id),
  ).size

  const list: Omit<Achievement, 'done'>[] = [
    { id: 'first-step', title: 'Первый шаг', note: 'Пройдите первый урок', value: Math.min(completed, 1), target: 1 },
    { id: 'five-lessons', title: 'В ритме', note: 'Пройдите 5 уроков', value: Math.min(completed, 5), target: 5 },
    { id: 'hangul', title: 'Читаю хангыль', note: 'Пройдите все 4 урока алфавита', value: LESSONS.slice(0, 4).filter((entry) => entry.lesson.id in state.lessons).length, target: 4 },
    { id: 'first-unit', title: 'Первая встреча', note: 'Закройте целый раздел', value: Math.min(unitsDone, 1), target: 1 },
    { id: 'streak-7', title: 'Неделя подряд', note: 'Занимайтесь 7 дней без пропусков', value: Math.min(streak, 7), target: 7 },
    { id: 'streak-30', title: 'Месяц подряд', note: '30 дней с корейским', value: Math.min(streak, 30), target: 30 },
    { id: 'words-100', title: 'Сто слов', note: '100 слов в памяти', value: Math.min(strong, 100), target: 100 },
    { id: 'perfect-3', title: 'Без ошибок', note: '3 урока на три звезды', value: Math.min(perfect, 3), target: 3 },
    { id: 'reviews-100', title: 'Память', note: '100 повторений', value: Math.min(state.reviews.total, 100), target: 100 },
    { id: 'course', title: 'До B1', note: 'Пройдите весь курс', value: Math.min(completed, TOTAL_LESSONS), target: TOTAL_LESSONS },
  ]

  return list.map((item) => ({ ...item, done: item.value >= item.target }))
}

export function courseProgress(state: LearnerState): { lessons: number; words: number; accuracy: number } {
  return {
    lessons: Object.keys(state.lessons).length,
    words: Object.keys(state.words).length,
    accuracy: state.exercises.total ? Math.round((state.exercises.correct / state.exercises.total) * 100) : 0,
  }
}

export const totalWords = TOTAL_WORDS
