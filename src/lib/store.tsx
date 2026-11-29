import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import type { ReactNode } from 'react'

import type { LearnerState, Lesson, Rating, WordState } from '../shared/types'
import { GRAMMAR_CARDS, WORDS, type CourseGrammar, type CourseWord } from '../data/course'
import { countStreak, previousDayKey, todayKey, weeklyXp } from './format'
import { dueWords as selectDue, firstSchedule, schedule } from './srs'
import { cloudConfigured, supabase } from './supabase'

const STORAGE_KEY = 'hangeoreum.learner.v1'

export const GOALS = [10, 20, 30, 50]

export const EMPTY_STATE: LearnerState = {
  v: 1,
  xp: 0,
  goal: 20,
  streak: 0,
  bestStreak: 0,
  lastDay: null,
  days: {},
  lessons: {},
  words: {},
  grammar: {},
  exercises: { correct: 0, total: 0 },
  reviews: { correct: 0, total: 0 },
  createdAt: Date.now(),
}

export type CloudStatus = 'off' | 'idle' | 'syncing' | 'synced' | 'error'

interface AuthUser {
  id: string
  email?: string
}

export interface LessonResultInput {
  stars: number
  correct: number
  total: number
  words: { id: string; known: boolean }[]
}

interface LearnerContextValue {
  state: LearnerState
  user: AuthUser | null
  username: string
  authReady: boolean
  cloud: CloudStatus
  cloudConfigured: boolean
  due: CourseWord[]
  dueGrammar: CourseGrammar[]
  todayXP: number
  completeLesson: (lesson: Lesson, result: LessonResultInput) => void
  rateWord: (wordId: string, rating: Rating) => void
  rateGrammar: (cardId: string, rating: Rating) => void
  setGoal: (goal: number) => void
  reset: () => Promise<void>
  signIn: (email: string, password: string) => Promise<{ error?: string }>
  signUp: (email: string, password: string, username: string) => Promise<{ error?: string }>
  signOut: () => Promise<void>
}

const LearnerContext = createContext<LearnerContextValue | null>(null)

function normalize(value: unknown): LearnerState | null {
  if (!value || typeof value !== 'object') return null
  const raw = value as Partial<LearnerState>
  if (raw.v !== 1 || typeof raw.xp !== 'number') return null
  return {
    ...EMPTY_STATE,
    ...raw,
    days: raw.days ?? {},
    lessons: raw.lessons ?? {},
    words: raw.words ?? {},
    grammar: raw.grammar ?? {},
    exercises: raw.exercises ?? { correct: 0, total: 0 },
    reviews: raw.reviews ?? { correct: 0, total: 0 },
    createdAt: typeof raw.createdAt === 'number' ? raw.createdAt : Date.now(),
  }
}

function readLocal(): LearnerState {
  try {
    const stored = localStorage.getItem(STORAGE_KEY)
    return stored ? (normalize(JSON.parse(stored)) ?? { ...EMPTY_STATE, createdAt: Date.now() }) : { ...EMPTY_STATE, createdAt: Date.now() }
  } catch {
    return { ...EMPTY_STATE, createdAt: Date.now() }
  }
}

function withStreak(state: LearnerState, day: string): LearnerState {
  if (state.lastDay === day) return { ...state, streak: state.streak || 1 }
  const streak = state.lastDay === previousDayKey(day) ? state.streak + 1 : 1
  return { ...state, lastDay: day, streak, bestStreak: Math.max(state.bestStreak, streak) }
}

function bumpDay(state: LearnerState, day: string, patch: { xp: number; lessons?: number; reviews?: number }): LearnerState {
  const current = state.days[day] ?? { xp: 0, lessons: 0, reviews: 0 }
  return {
    ...state,
    days: {
      ...state.days,
      [day]: {
        xp: current.xp + patch.xp,
        lessons: current.lessons + (patch.lessons ?? 0),
        reviews: current.reviews + (patch.reviews ?? 0),
      },
    },
  }
}

export function mergeStates(a: LearnerState, b: LearnerState): LearnerState {
  const words: Record<string, WordState> = { ...a.words }
  for (const [id, other] of Object.entries(b.words)) {
    const mine = words[id]
    if (!mine) {
      words[id] = other
      continue
    }
    words[id] =
      other.reps > mine.reps || (other.reps === mine.reps && other.interval > mine.interval) ? other : mine
  }

  const grammar: Record<string, WordState> = { ...a.grammar }
  for (const [id, other] of Object.entries(b.grammar)) {
    const mine = grammar[id]
    if (!mine) {
      grammar[id] = other
      continue
    }
    grammar[id] =
      other.reps > mine.reps || (other.reps === mine.reps && other.interval > mine.interval)
        ? other
        : mine
  }

  const lessons = { ...b.lessons }
  for (const [id, mine] of Object.entries(a.lessons)) {
    const other = lessons[id]
    lessons[id] = other
      ? { at: Math.min(mine.at, other.at), stars: Math.max(mine.stars, other.stars), best: Math.max(mine.best, other.best) }
      : mine
  }

  const days = { ...b.days }
  for (const [day, mine] of Object.entries(a.days)) {
    const other = days[day]
    days[day] = other
      ? { xp: Math.max(mine.xp, other.xp), lessons: Math.max(mine.lessons, other.lessons), reviews: Math.max(mine.reviews, other.reviews) }
      : mine
  }

  const lastDay = [a.lastDay, b.lastDay].filter(Boolean).sort().pop() ?? null
  const merged: LearnerState = {
    v: 1,
    xp: Math.max(a.xp, b.xp),
    goal: b.goal || a.goal,
    streak: Math.max(a.streak, b.streak),
    bestStreak: Math.max(a.bestStreak, b.bestStreak),
    lastDay,
    days,
    lessons,
    words,
    grammar,
    exercises: {
      correct: Math.max(a.exercises.correct, b.exercises.correct),
      total: Math.max(a.exercises.total, b.exercises.total),
    },
    reviews: {
      correct: Math.max(a.reviews.correct, b.reviews.correct),
      total: Math.max(a.reviews.total, b.reviews.total),
    },
    createdAt: Math.min(a.createdAt, b.createdAt),
  }
  merged.streak = Math.max(merged.streak, countStreak(merged.days))
  merged.bestStreak = Math.max(merged.bestStreak, merged.streak)
  return merged
}

function authMessage(message: string): string {
  const lower = message.toLowerCase()
  if (lower.includes('invalid login')) return 'Неверная почта или пароль.'
  if (lower.includes('email not confirmed')) return 'Сначала подтвердите почту — проверьте ящик.'
  if (lower.includes('already registered')) return 'Аккаунт с этой почтой уже существует.'
  if (lower.includes('database error') || lower.includes('username_taken') || lower.includes('duplicate key'))
    return 'Это имя уже занято. Придумайте другое.'
  if (lower.includes('password')) return 'Пароль должен быть не короче 6 символов.'
  if (lower.includes('rate limit')) return 'Слишком много попыток. Подождите минуту.'
  return 'Не получилось. Попробуйте ещё раз.'
}

export function LearnerProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<LearnerState>(readLocal)
  const [user, setUser] = useState<AuthUser | null>(null)
  const [username, setUsername] = useState('')
  const [authReady, setAuthReady] = useState(!cloudConfigured)
  const [cloud, setCloud] = useState<CloudStatus>(cloudConfigured ? 'idle' : 'off')
  const hydratedFor = useRef<string | null>(null)
  // Until a cloud read succeeds, local data must not overwrite the cloud copy.
  const pushBlocked = useRef(true)

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
    } catch {
      /* storage may be full or disabled */
    }
  }, [state])

  const pushCloud = useCallback(async (next: LearnerState, userId: string) => {
    if (!supabase) return
    setCloud('syncing')
    const stamp = new Date().toISOString()
    const [progress, weekly, profile] = await Promise.all([
      supabase.from('progress').upsert({ user_id: userId, data: next, updated_at: stamp }),
      // The server owns the week boundary, cohort and XP clamp.
      supabase.rpc('weekly_sync', { p_xp: weeklyXp(next) }),
      supabase.from('profiles').update({ daily_goal: next.goal, updated_at: stamp }).eq('id', userId),
    ])
    setCloud(progress.error || weekly.error || profile.error ? 'error' : 'synced')
  }, [])

  const hydrate = useCallback(
    async (account: AuthUser) => {
      if (!supabase) return
      setUser(account)
      setCloud('syncing')
      const [profile, remote] = await Promise.all([
        supabase.from('profiles').select('username, daily_goal').eq('id', account.id).maybeSingle(),
        supabase.from('progress').select('data').eq('user_id', account.id).maybeSingle(),
      ])
      if (profile.data?.username) setUsername(profile.data.username as string)
      if (profile.error || remote.error) {
        // Never overwrite the cloud copy with local data after a failed read.
        setCloud('error')
        return
      }
      pushBlocked.current = false
      const remoteState = normalize(remote.data?.data)
      const local = readLocal()
      const hasLocal = local.xp > 0 || Object.keys(local.lessons).length > 0
      const merged = remoteState ? (hasLocal ? mergeStates(local, remoteState) : remoteState) : local
      if (profile.data?.daily_goal && !hasLocal) merged.goal = Number(profile.data.daily_goal) || merged.goal
      setState(merged)
      setCloud('synced')
      await pushCloud(merged, account.id)
    },
    [pushCloud],
  )

  useEffect(() => {
    if (!supabase) return
    let active = true

    supabase.auth.getSession().then(({ data }) => {
      if (!active) return
      if (data.session?.user) {
        const account = { id: data.session.user.id, email: data.session.user.email ?? undefined }
        if (hydratedFor.current !== account.id) {
          hydratedFor.current = account.id
          void hydrate(account)
        }
      } else {
        setAuthReady(true)
      }
    })

    const { data: listener } = supabase.auth.onAuthStateChange((event, session) => {
      if (!active) return
      setAuthReady(true)
      if (event === 'SIGNED_OUT') {
        hydratedFor.current = null
        pushBlocked.current = true
        setUser(null)
        setUsername('')
        setState({ ...EMPTY_STATE, createdAt: Date.now() })
        setCloud('idle')
        return
      }
      if (session?.user && event !== 'TOKEN_REFRESHED' && hydratedFor.current !== session.user.id) {
        hydratedFor.current = session.user.id
        void hydrate({ id: session.user.id, email: session.user.email ?? undefined })
      }
    })

    return () => {
      active = false
      listener.subscription.unsubscribe()
    }
  }, [hydrate])

  useEffect(() => {
    if (!user || !supabase || pushBlocked.current) return
    const timer = setTimeout(() => {
      void pushCloud(state, user.id)
    }, 1500)
    return () => clearTimeout(timer)
  }, [state, user, pushCloud])

  const due = useMemo(() => selectDue(state.words, WORDS), [state.words])
  const dueGrammar = useMemo(() => {
    const now = Date.now()
    return GRAMMAR_CARDS.filter((card) => {
      const cardState = state.grammar[card.id]
      return cardState && cardState.reps > 0 && cardState.due <= now
    }).sort((a, b) => (state.grammar[a.id]?.due ?? 0) - (state.grammar[b.id]?.due ?? 0))
  }, [state.grammar])
  const todayXP = state.days[todayKey()]?.xp ?? 0

  const completeLesson = useCallback((lesson: Lesson, result: LessonResultInput) => {
    const now = Date.now()
    const day = todayKey()
    setState((prev) => {
      const words = { ...prev.words }
      for (const item of result.words) {
        if (!words[item.id]) words[item.id] = firstSchedule(item.known, now)
      }
      const previous = prev.lessons[lesson.id]
      // Repeating a finished lesson keeps the habit but pays practice XP only.
      const gained = previous ? 2 : 10 + result.stars * 2
      const accuracy = result.total ? Math.round((result.correct / result.total) * 100) : 0
      const grammar = { ...prev.grammar }
      for (const card of GRAMMAR_CARDS) {
        if (card.lessonId === lesson.id && !grammar[card.id]) grammar[card.id] = firstSchedule(false, now)
      }
      const lessons = {
        ...prev.lessons,
        [lesson.id]: {
          at: now,
          stars: Math.max(previous?.stars ?? 0, result.stars),
          best: Math.max(previous?.best ?? 0, accuracy),
        },
      }
      const next = bumpDay(
        {
          ...prev,
          xp: prev.xp + gained,
          words,
          grammar,
          lessons,
          exercises: {
            correct: prev.exercises.correct + result.correct,
            total: prev.exercises.total + result.total,
          },
        },
        day,
        { xp: gained, lessons: 1 },
      )
      return withStreak(next, day)
    })
  }, [])

  const rateWord = useCallback((wordId: string, rating: Rating) => {
    const now = Date.now()
    const day = todayKey()
    setState((prev) => {
      const current = prev.words[wordId]
      if (!current) return prev
      const gained = 2
      const next = bumpDay(
        {
          ...prev,
          xp: prev.xp + gained,
          words: { ...prev.words, [wordId]: schedule(current, rating, now) },
          reviews: {
            correct: prev.reviews.correct + (rating === 'again' ? 0 : 1),
            total: prev.reviews.total + 1,
          },
        },
        day,
        { xp: gained, reviews: 1 },
      )
      return withStreak(next, day)
    })
  }, [])

  const rateGrammar = useCallback((cardId: string, rating: Rating) => {
    const now = Date.now()
    const day = todayKey()
    setState((prev) => {
      const current = prev.grammar[cardId]
      if (!current) return prev
      const gained = 2
      const next = bumpDay(
        {
          ...prev,
          xp: prev.xp + gained,
          grammar: { ...prev.grammar, [cardId]: schedule(current, rating, now) },
          reviews: {
            correct: prev.reviews.correct + (rating === 'again' ? 0 : 1),
            total: prev.reviews.total + 1,
          },
        },
        day,
        { xp: gained, reviews: 1 },
      )
      return withStreak(next, day)
    })
  }, [])

  const setGoal = useCallback((goal: number) => {
    setState((prev) => ({ ...prev, goal }))
  }, [])

  const reset = useCallback(async () => {
    const fresh = { ...EMPTY_STATE, createdAt: Date.now() }
    setState(fresh)
    if (user && supabase) {
      await supabase.from('progress').upsert({ user_id: user.id, data: fresh, updated_at: new Date().toISOString() })
      await supabase.rpc('weekly_sync', { p_xp: 0 })
    }
  }, [user])

  const signIn = useCallback(async (email: string, password: string) => {
    if (!supabase) return { error: 'Синхронизация не настроена.' }
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password })
    return error ? { error: authMessage(error.message) } : {}
  }, [])

  const signUp = useCallback(async (email: string, password: string, rawName: string) => {
    if (!supabase) return { error: 'Синхронизация не настроена.' }
    const candidate = rawName.trim().toLowerCase().replace(/\s+/g, '_')
    if (!/^[a-z0-9_]{3,20}$/.test(candidate)) {
      return { error: 'Имя: 3–20 символов, латиница, цифры и подчёркивание.' }
    }
    const { data: available, error: check } = await supabase.rpc('username_available', { candidate })
    if (check) return { error: 'Не удалось проверить имя. Попробуйте ещё раз.' }
    if (!available) return { error: 'Это имя уже занято. Придумайте другое.' }
    const { error } = await supabase.auth.signUp({
      email: email.trim(),
      password,
      options: { data: { username: candidate } },
    })
    return error ? { error: authMessage(error.message) } : {}
  }, [])

  const signOut = useCallback(async () => {
    if (!supabase) return
    await supabase.auth.signOut()
  }, [])

  const value = useMemo<LearnerContextValue>(
    () => ({
      state,
      user,
      username,
      authReady,
      cloud,
      cloudConfigured,
      due,
      dueGrammar,
      todayXP,
      completeLesson,
      rateWord,
      rateGrammar,
      setGoal,
      reset,
      signIn,
      signUp,
      signOut,
    }),
    [
      state,
      user,
      username,
      authReady,
      cloud,
      due,
      dueGrammar,
      todayXP,
      completeLesson,
      rateWord,
      rateGrammar,
      setGoal,
      reset,
      signIn,
      signUp,
      signOut,
    ],
  )

  return <LearnerContext.Provider value={value}>{children}</LearnerContext.Provider>
}

export function useLearner(): LearnerContextValue {
  const value = useContext(LearnerContext)
  if (!value) throw new Error('useLearner must be used inside LearnerProvider')
  return value
}
