// Types shared by the curriculum data, the progress store and the UI.

/** The learner this course was built for. */
export const SPECIAL = 'Lolo'

export const BRAND = '한걸음'
export const BRAND_SUB = 'корейский с нуля'
export const BRAND_LATIN = 'Han-georeum'

export type Level = 'A0' | 'A1' | 'A2' | 'B1'

export const LEVEL_LABEL: Record<Level, string> = {
  A0: 'хангыль и первые фразы',
  A1: 'выживание в городе',
  A2: 'повседневные разговоры',
  B1: 'уверенный разговор',
}

export interface Vocab {
  ko: string
  rom: string
  ru: string
}

export interface Example {
  ko: string
  rom: string
  ru: string
}

export interface GrammarPoint {
  pattern: string
  ru: string
  /** Plain-language reason to care about the rule, shown to A0–A1 learners. */
  why?: string
  note: string
  examples: Example[]
}

export interface DialogueLine {
  speaker: string
  ko: string
  rom: string
  ru: string
}

export interface Dialogue {
  scene: string
  lines: DialogueLine[]
}

export interface Letter {
  glyph: string
  rom: string
  name: string
  example: string
  exampleRom: string
  tip?: string
}

export interface Note {
  title: string
  /** Plain-language reason to care, same shape as a grammar point's «why». */
  why?: string
  text: string
  /** One short example, already romanised and translated. */
  example?: string
}

interface LessonBase {
  id: string
  ko: string
  ru: string
  minutes: number
}

export interface WordsLesson extends LessonBase {
  kind: 'words'
  vocab: Vocab[]
  grammar: GrammarPoint[]
  dialogue: Dialogue
}

export interface HangulLesson extends LessonBase {
  kind: 'hangul'
  letters: Letter[]
  notes: Note[]
}

export type Lesson = WordsLesson | HangulLesson

export interface Unit {
  id: string
  number: number
  ko: string
  ru: string
  level: Level
  about: string
  lessons: Lesson[]
}

export type Rating = 'again' | 'hard' | 'good' | 'easy'

export interface WordState {
  due: number
  interval: number
  ease: number
  reps: number
  lapses: number
}

export interface LessonProgress {
  at: number
  stars: number
  best: number
}

export interface DayStat {
  xp: number
  lessons: number
  reviews: number
}

export interface LearnerState {
  v: 1
  xp: number
  goal: number
  streak: number
  bestStreak: number
  lastDay: string | null
  days: Record<string, DayStat>
  lessons: Record<string, LessonProgress>
  words: Record<string, WordState>
  grammar: Record<string, WordState>
  exercises: { correct: number; total: number }
  reviews: { correct: number; total: number }
  createdAt: number
}
