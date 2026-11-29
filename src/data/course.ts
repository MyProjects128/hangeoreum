import {
  BATCHIM,
  COMPOUND_VOWELS,
  CONSONANTS,
  DOUBLE_CONSONANTS,
  HANGUL_NOTES,
  VOWELS,
} from './hangul'
import { UNITS_A } from './units-a'
import { UNITS_B } from './units-b'
import { UNITS_C } from './units-c'
import { UNITS_D } from './units-d'
import { UNITS_E } from './units-e'
import { UNITS_F } from './units-f'
import type { Example, Lesson, Unit, WordsLesson } from '../shared/types'

export const HANGUL_UNIT: Unit = {
  id: 'u0',
  number: 0,
  ko: '한글',
  ru: 'Хангыль',
  level: 'A0',
  about: 'Читать по-корейски за четыре урока',
  lessons: [
    {
      id: 'u0l1',
      ko: '모음',
      ru: 'Гласные',
      minutes: 8,
      kind: 'hangul',
      letters: VOWELS,
      notes: HANGUL_NOTES.u0l1,
    },
    {
      id: 'u0l2',
      ko: '자음',
      ru: 'Согласные',
      minutes: 9,
      kind: 'hangul',
      letters: CONSONANTS,
      notes: HANGUL_NOTES.u0l2,
    },
    {
      id: 'u0l3',
      ko: '복합 모음',
      ru: 'Составные и сдвоенные',
      minutes: 10,
      kind: 'hangul',
      letters: [...COMPOUND_VOWELS, ...DOUBLE_CONSONANTS],
      notes: HANGUL_NOTES.u0l3,
    },
    {
      id: 'u0l4',
      ko: '받침',
      ru: 'Конечные согласные',
      minutes: 10,
      kind: 'hangul',
      letters: BATCHIM,
      notes: HANGUL_NOTES.u0l4,
    },
  ],
}

export const COURSE: Unit[] = [
  HANGUL_UNIT,
  ...UNITS_A,
  ...UNITS_B,
  ...UNITS_C,
  ...UNITS_D,
  ...UNITS_E,
  ...UNITS_F,
]

export interface CourseWord {
  id: string
  lessonId: string
  unitId: string
  unitNumber: number
  ko: string
  rom: string
  ru: string
}

export interface LessonEntry {
  unit: Unit
  lesson: Lesson
  /** Position inside its unit, one-based. */
  number: number
  /** Position in the whole course, zero-based. */
  index: number
}

export const LESSONS: LessonEntry[] = []
for (const unit of COURSE) {
  unit.lessons.forEach((lesson, i) => {
    LESSONS.push({ unit, lesson, number: i + 1, index: LESSONS.length })
  })
}

export const LESSON_MAP = new Map(LESSONS.map((entry) => [entry.lesson.id, entry]))

export const WORDS: CourseWord[] = []
for (const unit of COURSE) {
  for (const lesson of unit.lessons) {
    if (lesson.kind !== 'words') continue
    lesson.vocab.forEach((v, i) => {
      WORDS.push({
        id: `${lesson.id}.${i}`,
        lessonId: lesson.id,
        unitId: unit.id,
        unitNumber: unit.number,
        ko: v.ko,
        rom: v.rom,
        ru: v.ru,
      })
    })
  }
}

export const WORD_MAP = new Map(WORDS.map((word) => [word.id, word]))

export interface CourseGrammar {
  id: string
  lessonId: string
  unitId: string
  unitNumber: number
  pattern: string
  ru: string
  note: string
  examples: Example[]
}

/** One reviewable card per grammar point, keyed by lesson and index. */
export const GRAMMAR_CARDS: CourseGrammar[] = []
for (const unit of COURSE) {
  for (const lesson of unit.lessons) {
    if (lesson.kind !== 'words') continue
    lesson.grammar.forEach((point, index) => {
      GRAMMAR_CARDS.push({
        id: `${lesson.id}.g${index}`,
        lessonId: lesson.id,
        unitId: unit.id,
        unitNumber: unit.number,
        pattern: point.pattern,
        ru: point.ru,
        note: point.note,
        examples: point.examples,
      })
    })
  }
}

export const GRAMMAR_MAP = new Map(GRAMMAR_CARDS.map((card) => [card.id, card]))

export function grammarOfLesson(lessonId: string): CourseGrammar[] {
  return GRAMMAR_CARDS.filter((card) => card.lessonId === lessonId)
}

export const TOTAL_LESSONS = LESSONS.length
export const TOTAL_WORDS = WORDS.length
export const TOTAL_GRAMMAR = GRAMMAR_CARDS.length

export function wordsOfLesson(lesson: Lesson): CourseWord[] {
  return lesson.kind === 'words' ? WORDS.filter((word) => word.lessonId === lesson.id) : []
}

export function getLesson(id: string | undefined): LessonEntry | undefined {
  return id ? LESSON_MAP.get(id) : undefined
}

export function nextLessonAfter(completed: Record<string, unknown>): LessonEntry {
  return LESSONS.find((entry) => !(entry.lesson.id in completed)) ?? LESSONS[LESSONS.length - 1]
}

export function isWordsLesson(lesson: Lesson): lesson is WordsLesson {
  return lesson.kind === 'words'
}
