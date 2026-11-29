import type { CourseWord } from '../data/course'
import { WORDS } from '../data/course'
import type { HangulLesson, Lesson, Letter, Vocab, WordsLesson } from '../shared/types'

export type Exercise =
  | {
      kind: 'choice'
      id: string
      prompt: string
      promptKo: boolean
      options: string[]
      optionsKo: boolean
      answer: string
      hint?: string
    }
  | { kind: 'listen'; id: string; audio: string; options: string[]; answer: string }
  | { kind: 'order'; id: string; prompt: string; answer: string[]; bank: string[]; translation: string }
  | { kind: 'blank'; id: string; sentence: string[]; answer: string; options: string[]; translation: string }
  | { kind: 'match'; id: string; pairs: { ko: string; ru: string }[] }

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

const PARTICLES = ['은', '는', '이', '가', '을', '를', '에', '에서', '도', '만', '와', '과', '로', '으로']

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

function choiceOptions(correct: string, pool: string[]): string[] {
  const distractors = unique(pool.filter((option) => option !== correct))
  return unique([correct, ...sample(distractors, 3)])
}

function meaningExercise(id: string, word: Vocab, pool: Vocab[]): Exercise {
  const extra = pool.filter((item) => item.ru !== word.ru).map((item) => item.ru)
  return {
    kind: 'choice',
    id,
    prompt: word.ko,
    promptKo: true,
    options: choiceOptions(word.ru, [...extra, ...WORDS.map((item) => item.ru)]),
    optionsKo: false,
    answer: word.ru,
    hint: word.rom,
  }
}

function reverseExercise(id: string, word: Vocab, pool: Vocab[]): Exercise {
  const extra = pool.filter((item) => item.ko !== word.ko).map((item) => item.ko)
  return {
    kind: 'choice',
    id,
    prompt: word.ru,
    promptKo: false,
    options: choiceOptions(word.ko, [...extra, ...WORDS.map((item) => item.ko)]),
    optionsKo: true,
    answer: word.ko,
    hint: 'Выберите корейское слово',
  }
}

function listenExercise(id: string, word: Vocab, pool: Vocab[]): Exercise {
  const extra = pool.filter((item) => item.ru !== word.ru).map((item) => item.ru)
  return {
    kind: 'listen',
    id,
    audio: word.ko,
    options: choiceOptions(word.ru, [...extra, ...WORDS.map((item) => item.ru)]),
    answer: word.ru,
  }
}

function matchExercise(id: string, words: CourseWord[], all: CourseWord[]): Exercise {
  const picked = sample(words.length >= 5 ? words : all, 5)
  return {
    kind: 'match',
    id,
    pairs: picked.map((word) => ({ ko: word.ko, ru: word.ru })),
  }
}

function orderExercises(lesson: WordsLesson): Exercise[] {
  const lines = linesOf(lesson).filter((line) => line.tokens.length >= 3 && line.tokens.length <= 8)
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
      options: choiceOptions(answer, PARTICLES),
      translation: line.ru,
    }
  }
  return null
}

export function buildWordsExercises(lesson: WordsLesson): Exercise[] {
  const vocab = lesson.vocab
  const pool = vocab
  const courseWords = WORDS.filter((word) => word.lessonId === lesson.id)
  const exercises: Exercise[] = []

  ;[0, 1].forEach((index) => {
    if (!vocab[index]) return
    exercises.push(
      index === 0 ? meaningExercise('choice-0', vocab[index], pool) : reverseExercise('choice-1', vocab[index], pool),
    )
  })
  if (vocab[2]) exercises.push(listenExercise('listen-0', vocab[2], pool))
  exercises.push(matchExercise('match-0', courseWords, WORDS))
  exercises.push(...orderExercises(lesson))
  const blank = blankExercise(lesson)
  if (blank) exercises.push(blank)

  let cursor = 3
  let round = 0
  while (exercises.length < 10 && vocab.length > 0) {
    const word = vocab[cursor % vocab.length]
    exercises.push(
      round % 2 === 0
        ? meaningExercise(`m-${round}-${cursor}`, word, pool)
        : reverseExercise(`r-${round}-${cursor}`, word, pool),
    )
    cursor += 2
    round += 1
  }

  const [first, ...rest] = exercises
  return [first, ...shuffle(rest)]
}

function hangulChoice(id: string, letter: Letter, letters: Letter[], mode: 'glyph' | 'sound' | 'syllable'): Exercise {
  if (mode === 'glyph') {
    return {
      kind: 'choice',
      id,
      prompt: letter.rom,
      promptKo: false,
      options: choiceOptions(letter.glyph, letters.map((item) => item.glyph)),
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
      options: choiceOptions(letter.rom, letters.map((item) => item.rom)),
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
    options: choiceOptions(letter.exampleRom, letters.map((item) => item.exampleRom)),
    optionsKo: false,
    answer: letter.exampleRom,
    hint: 'Прочитайте слог',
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
    options: choiceOptions(listenLetter.exampleRom, letters.map((letter) => letter.exampleRom)),
    answer: listenLetter.exampleRom,
  })

  const [first, ...rest] = exercises
  return [first, ...shuffle(rest)]
}

export function buildExercises(lesson: Lesson): Exercise[] {
  return lesson.kind === 'hangul' ? buildHangulExercises(lesson) : buildWordsExercises(lesson)
}
