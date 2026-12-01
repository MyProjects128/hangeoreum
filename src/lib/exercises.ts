import type { CourseWord } from '../data/course'
import { WORDS } from '../data/course'
import type { HangulLesson, Lesson, Letter, Vocab, WordsLesson } from '../shared/types'

interface Common {
  wordId?: string
  wordIds?: string[]
  warm?: boolean
}

export type Exercise =
  | ({
      kind: 'choice'
      id: string
      prompt: string
      promptKo: boolean
      options: string[]
      optionsKo: boolean
      answer: string
      hint?: string
    } & Common)
  | ({ kind: 'listen'; id: string; audio: string; options: string[]; answer: string } & Common)
  | ({ kind: 'order'; id: string; prompt: string; answer: string[]; bank: string[]; translation: string } & Common)
  | ({ kind: 'blank'; id: string; sentence: string[]; answer: string; options: string[]; translation: string } & Common)
  | ({ kind: 'match'; id: string; pairs: { ko: string; ru: string }[] } & Common)
  | ({
      kind: 'type'
      id: string
      prompt: string
      promptKo: boolean
      answer: string
      rom?: string
      hint?: string
    } & Common)

export interface BuildOptions {
  /** Words that are due for review and should warm up the lesson. */
  reviewWords?: CourseWord[]
  /** Words from the same unit, used for closer distractors and pair matching. */
  unitWords?: CourseWord[]
}

const shuffle = <T,>(items: T[]): T[] => {
  const copy = [...items]
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[copy[i], copy[j]] = [copy[j], copy[i]]
  }
  return copy
}

const sample = <T,>(items: T[], count: number): T[] => shuffle(items).slice(0, count)
const unique = (items: string[]): string[] => [...new Set(items)]

function uniqueBy<T>(items: T[], key: (item: T) => string): T[] {
  const seen = new Set<string>()
  return items.filter((item) => {
    const value = key(item)
    if (seen.has(value)) return false
    seen.add(value)
    return true
  })
}

const PARTICLES = ['은', '는', '이', '가', '을', '를', '에', '에서', '도', '만', '와', '과', '로', '으로']

const ALL_RU = WORDS.map((word) => word.ru)
const ALL_KO = WORDS.map((word) => word.ko)

interface RawLine {
  ko: string
  ru: string
  tokens: string[]
}

const clean = (text: string): string[] => text.replace(/[.?!,]+$/u, '').split(/\s+/).filter(Boolean)

function linesOf(lesson: WordsLesson): RawLine[] {
  return lesson.dialogue.lines.map((line) => ({
    ko: line.ko,
    ru: line.ru,
    tokens: clean(line.ko),
  }))
}

function choiceOptions(correct: string, preferred: string[], fallback: string[]): string[] {
  const nearby = unique(preferred).filter((option) => option !== correct)
  const nearPicked = sample(nearby, 3)
  const far = unique(fallback).filter((option) => option !== correct && !nearPicked.includes(option))
  const farPicked = sample(far, Math.max(0, 3 - nearPicked.length))
  // Never keep the correct answer in a fixed position.
  return shuffle(unique([correct, ...nearPicked, ...farPicked]))
}

const lessonWordId = (lesson: WordsLesson, index: number): string => `${lesson.id}.${index}`

function meaningExercise(
  id: string,
  word: Vocab,
  pool: Vocab[],
  wordId: string,
  warm = false,
): Exercise {
  const extra = pool.filter((item) => item.ru !== word.ru).map((item) => item.ru)
  return {
    kind: 'choice',
    id,
    prompt: word.ko,
    promptKo: true,
    options: choiceOptions(word.ru, extra, ALL_RU),
    optionsKo: false,
    answer: word.ru,
    hint: word.rom,
    wordId,
    warm,
  }
}

function reverseExercise(
  id: string,
  word: Vocab,
  pool: Vocab[],
  wordId: string,
  warm = false,
): Exercise {
  const extra = pool.filter((item) => item.ko !== word.ko).map((item) => item.ko)
  return {
    kind: 'choice',
    id,
    prompt: word.ru,
    promptKo: false,
    options: choiceOptions(word.ko, extra, ALL_KO),
    optionsKo: true,
    answer: word.ko,
    hint: 'Выбери корейское слово',
    wordId,
    warm,
  }
}

function listenExercise(id: string, word: Vocab, pool: Vocab[], wordId: string): Exercise {
  const extra = pool.filter((item) => item.ru !== word.ru).map((item) => item.ru)
  return {
    kind: 'listen',
    id,
    audio: word.ko,
    options: choiceOptions(word.ru, extra, ALL_RU),
    answer: word.ru,
    wordId,
  }
}

function typeKoExercise(id: string, word: Vocab, wordId: string): Exercise {
  return {
    kind: 'type',
    id,
    prompt: word.ru,
    promptKo: false,
    answer: word.ko,
    rom: word.rom,
    hint: 'Напишите по-корейски. Можно романизацией, если нет корейской клавиатуры.',
    wordId,
  }
}

function typeRuExercise(id: string, word: Vocab, wordId: string): Exercise {
  return {
    kind: 'type',
    id,
    prompt: word.ko,
    promptKo: true,
    answer: word.ru,
    hint: 'Напишите перевод по-русски.',
    wordId,
  }
}

function matchExercise(id: string, lesson: WordsLesson, unitWords: CourseWord[]): Exercise {
  const lessonWords = WORDS.filter((word) => word.lessonId === lesson.id)
  const bag = lessonWords.length >= 5 ? lessonWords : unitWords.length >= 5 ? unitWords : WORDS
  const picked = uniqueBy(sample(bag, 5), (word) => word.ko)
  return {
    kind: 'match',
    id,
    pairs: picked.map((word) => ({ ko: word.ko, ru: word.ru })),
    wordIds: picked.map((word) => word.id),
  }
}

function orderExercises(lesson: WordsLesson): Exercise[] {
  const lines = linesOf(lesson).filter((line) => line.tokens.length >= 3 && line.tokens.length <= 9)
  return sample(lines, 2).map((line, i) => ({
    kind: 'order' as const,
    id: `order-${i}`,
    prompt: line.ru,
    answer: line.tokens,
    bank: shuffle(line.tokens),
    translation: line.ko,
  }))
}

function blankExercise(lesson: WordsLesson): Exercise | null {
  for (const line of linesOf(lesson)) {
    if (line.tokens.length < 3) continue
    const index = line.tokens.findIndex((token) => PARTICLES.includes(token))
    if (index < 0) continue
    const answer = line.tokens[index]
    const sentence = line.tokens.map((token, i) => (i === index ? '___' : token))
    return {
      kind: 'blank',
      id: 'blank-0',
      sentence,
      answer,
      options: choiceOptions(answer, PARTICLES, PARTICLES),
      translation: line.ru,
    }
  }
  return null
}

export function buildWordsExercises(lesson: WordsLesson, options: BuildOptions = {}): Exercise[] {
  const vocab = lesson.vocab
  const unitVocab = (options.unitWords ?? []).map((word) => ({ ko: word.ko, rom: word.rom, ru: word.ru }))
  const pool = uniqueBy([...vocab, ...unitVocab], (word) => word.ko)
  const exercises: Exercise[] = []

  if (vocab[0]) exercises.push(meaningExercise('choice-0', vocab[0], pool, lessonWordId(lesson, 0)))
  if (vocab[1]) exercises.push(reverseExercise('choice-1', vocab[1], pool, lessonWordId(lesson, 1)))
  if (vocab[2]) exercises.push(listenExercise('listen-0', vocab[2], pool, lessonWordId(lesson, 2)))

  exercises.push(matchExercise('match-0', lesson, options.unitWords ?? []))
  exercises.push(...orderExercises(lesson))
  const blank = blankExercise(lesson)
  if (blank) exercises.push(blank)

  // Productive practice: writing the word, not just recognising it.
  const typed = sample(
    vocab.map((word, index) => ({ word, id: lessonWordId(lesson, index) })),
    Math.min(2, vocab.length),
  )
  typed.forEach((item, index) => {
    exercises.push(
      index === 0
        ? typeKoExercise('type-ko-0', item.word, item.id)
        : typeRuExercise('type-ru-0', item.word, item.id),
    )
  })

  // Every word in the lesson gets at least one exercise of its own.
  const covered = new Set(
    exercises.flatMap((exercise) => (exercise.wordId ? [exercise.wordId] : exercise.wordIds ?? [])),
  )
  const missing = vocab
    .map((word, index) => ({ word, id: lessonWordId(lesson, index) }))
    .filter((item) => !covered.has(item.id))

  missing.forEach((item, index) => {
    exercises.push(
      index % 3 === 2
        ? meaningExercise(`fill-choice-${index}`, item.word, pool, item.id)
        : typeKoExercise(`fill-type-${index}`, item.word, item.id),
    )
  })

  // Due words from earlier lessons open the practice as a warm-up.
  const warmups = (options.reviewWords ?? [])
    .filter((word) => word.lessonId !== lesson.id)
    .slice(0, 3)
    .map((word, index) =>
      meaningExercise(
        `warm-${index}`,
        { ko: word.ko, rom: word.rom, ru: word.ru },
        pool,
        word.id,
        true,
      ),
    )

  // Recognition comes first and writing last: a beginner meets meaning before
  // being asked to produce Korean from memory.
  const rank: Record<Exercise['kind'], number> = {
    choice: 0,
    listen: 0,
    match: 1,
    blank: 2,
    order: 3,
    type: 4,
  }
  const [first, ...rest] = exercises
  if (!first) return warmups
  const ordered = [...rest].sort((a, b) => rank[a.kind] - rank[b.kind])
  return [...warmups, first, ...ordered]
}

function hangulChoice(id: string, letter: Letter, letters: Letter[], mode: 'glyph' | 'sound' | 'syllable'): Exercise {
  if (mode === 'glyph') {
    return {
      kind: 'choice',
      id,
      prompt: letter.rom,
      promptKo: false,
      options: choiceOptions(letter.glyph, letters.map((item) => item.glyph), letters.map((item) => item.glyph)),
      optionsKo: true,
      answer: letter.glyph,
      hint: 'Найдите эту букву',
    }
  }
  if (mode === 'sound') {
    return {
      kind: 'choice',
      id,
      prompt: letter.glyph,
      promptKo: true,
      options: choiceOptions(letter.rom, letters.map((item) => item.rom), letters.map((item) => item.rom)),
      optionsKo: false,
      answer: letter.rom,
      hint: letter.name,
    }
  }
  return {
    kind: 'choice',
    id,
    prompt: letter.example,
    promptKo: true,
    options: choiceOptions(
      letter.exampleRom,
      letters.map((item) => item.exampleRom),
      letters.map((item) => item.exampleRom),
    ),
    optionsKo: false,
    answer: letter.exampleRom,
    hint: 'Прочитай слог',
  }
}

export function buildHangulExercises(lesson: HangulLesson): Exercise[] {
  const letters = lesson.letters
  const exercises: Exercise[] = []
  const picked = sample(letters, Math.min(6, letters.length))

  picked.slice(0, 3).forEach((letter, i) => exercises.push(hangulChoice(`h-${i}`, letter, letters, 'sound')))
  picked.slice(3, 5).forEach((letter, i) => exercises.push(hangulChoice(`g-${i}`, letter, letters, 'glyph')))
  picked.slice(0, 2).forEach((letter, i) => exercises.push(hangulChoice(`s-${i}`, letter, letters, 'syllable')))

  exercises.push({
    kind: 'match',
    id: 'match-0',
    pairs: sample(letters, 5).map((letter) => ({ ko: letter.glyph, ru: letter.rom })),
  })

  const listenLetter = picked[0]
  exercises.push({
    kind: 'listen',
    id: 'listen-0',
    audio: listenLetter.example,
    options: choiceOptions(
      listenLetter.exampleRom,
      letters.map((letter) => letter.exampleRom),
      letters.map((letter) => letter.exampleRom),
    ),
    answer: listenLetter.exampleRom,
  })

  const [first, ...rest] = exercises
  return [first, ...shuffle(rest)]
}

export function buildExercises(lesson: Lesson, options: BuildOptions = {}): Exercise[] {
  return lesson.kind === 'hangul' ? buildHangulExercises(lesson) : buildWordsExercises(lesson, options)
}

/** Lowercase, strip punctuation and collapse spaces. Keeps ё/е interchangeable. */
export function normalizeAnswer(value: string): string {
  return value
    .toLowerCase()
    .replace(/ё/g, 'е')
    .replace(/[.,!?;:'"«»()[\]]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

/** Accepts the Korean spelling or its romanization, with or without spaces. */
export function answerMatches(answer: string, value: string, alternatives: string[] = []): boolean {
  const input = normalizeAnswer(value)
  if (!input) return false
  const compactInput = input.replace(/\s/g, '')
  return [answer, ...alternatives]
    .filter(Boolean)
    .map(normalizeAnswer)
    .some((candidate) => candidate === input || candidate.replace(/\s/g, '') === compactInput)
}
