import type { LessonProgress, LearnerState, WordState } from '../shared/types'

const DAY_MS = 86_400_000

export const todayKey = (date = new Date()): string => {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

/** ISO week key (Monday) used for the leaderboard. */
export const weekKey = (date = new Date()): string => {
  const copy = new Date(date.getFullYear(), date.getMonth(), date.getDate())
  const day = (copy.getDay() + 6) % 7
  copy.setDate(copy.getDate() - day)
  return todayKey(copy)
}

export function previousDayKey(key: string): string {
  const [y, m, d] = key.split('-').map(Number)
  return todayKey(new Date(y, m - 1, d - 1))
}

export function plural(n: number, forms: [string, string, string]): string {
  const abs = Math.abs(n) % 100
  const last = abs % 10
  if (abs > 10 && abs < 20) return forms[2]
  if (last === 1) return forms[0]
  if (last >= 2 && last <= 4) return forms[1]
  return forms[2]
}

export const formatLongDate = (date = new Date()): string =>
  new Intl.DateTimeFormat('ru-RU', { weekday: 'long', day: 'numeric', month: 'long' }).format(date)

export function greeting(date = new Date()): string {
  const hour = date.getHours()
  if (hour < 5) return 'Доброй ночи'
  if (hour < 12) return 'Доброе утро'
  if (hour < 18) return 'Добрый день'
  return 'Добрый вечер'
}

/** Short label for a due interval, e.g. «10 мин», «2 дн.». */
export function intervalLabel(ms: number): string {
  if (ms < 3_600_000) return `${Math.max(1, Math.round(ms / 60_000))} мин`
  const hours = Math.round(ms / 3_600_000)
  if (hours < 24) return `${hours} ч`
  const days = Math.round(hours / 24)
  if (days < 30) return `${days} дн`
  const months = Math.round(days / 30)
  return `${months} мес`
}

export function wordsPerDayXp(state: LearnerState, key = todayKey()): number {
  return state.days[key]?.xp ?? 0
}

export function weeklyXp(state: LearnerState, key = weekKey()): number {
  return Object.entries(state.days)
    .filter(([day]) => weekKey(new Date(`${day}T12:00:00`)) === key)
    .reduce((sum, [, stat]) => sum + stat.xp, 0)
}

export function levelForXp(xp: number): { level: number; into: number; need: number } {
  // Gentle curve: level 2 at 100 XP, level 3 at 300, level 4 at 600 …
  let level = 1
  let need = 100
  let rest = xp
  while (rest >= need && level < 99) {
    rest -= need
    level += 1
    need = Math.round(need * 1.6)
  }
  return { level, into: rest, need }
}

export type Strength = 'new' | 'learning' | 'strong'

export function strengthOf(word: WordState | undefined): Strength {
  if (!word) return 'new'
  if (word.interval >= 8) return 'strong'
  if (word.reps >= 2) return 'learning'
  return 'new'
}

export function countStreak(days: Record<string, { xp: number }>, today = todayKey()): number {
  let cursor = days[today]?.xp ? today : previousDayKey(today)
  let streak = 0
  while (days[cursor]?.xp) {
    streak += 1
    cursor = previousDayKey(cursor)
  }
  return streak
}

export function daysAgo(n: number): Date {
  return new Date(Date.now() - n * DAY_MS)
}

export function localDayLabel(key: string): string {
  const date = new Date(`${key}T12:00:00`)
  return new Intl.DateTimeFormat('ru-RU', { weekday: 'short' }).format(date).replace('.', '')
}

export function starCount(progress: LessonProgress | undefined): number {
  return progress?.stars ?? 0
}
