import { Flame, Star, Volume2 } from 'lucide-react'
import type { ReactNode } from 'react'

import { speak } from '../../lib/speech'
import type { Level } from '../../shared/types'
import { cn } from '../lib/cx'

export function AudioButton({
  text,
  className,
  label = 'Прослушать',
}: {
  text: string
  className?: string
  label?: string
}) {
  return (
    <button
      type="button"
      aria-label={`${label}: ${text}`}
      onClick={(event) => {
        event.stopPropagation()
        speak(text)
      }}
      className={cn(
        'inline-grid h-9 w-9 shrink-0 place-items-center rounded-full border border-line bg-surface text-muted transition hover:border-ink hover:text-ink active:scale-95',
        className,
      )}
    >
      <Volume2 size={15} strokeWidth={1.8} />
    </button>
  )
}

/** A short personal note under a page or lesson title. */
export function Hint({ children, className = 'mt-4' }: { children: ReactNode; className?: string }) {
  return (
    <p
      className={cn(
        'max-w-[52ch] border-l-2 border-seal/25 pl-3 text-[12.5px] leading-relaxed text-muted',
        className,
      )}
    >
      {children}
    </p>
  )
}

export function DailyRing({
  value,
  goal,
  size = 104,
}: {
  value: number
  goal: number
  size?: number
}) {
  const ratio = Math.min(1, goal > 0 ? value / goal : 0)
  const radius = (size - 12) / 2
  const circumference = 2 * Math.PI * radius
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={radius} fill="none" stroke="var(--color-line)" strokeWidth="6" />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="var(--color-seal)"
          strokeWidth="6"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={circumference * (1 - ratio)}
          className="transition-[stroke-dashoffset] duration-700"
        />
      </svg>
      <div className="absolute inset-0 grid place-items-center text-center">
        <div>
          <p className="text-[20px] font-medium leading-none tabular-nums">{value}</p>
          <p className="mt-1 text-[10px] uppercase tracking-[0.14em] text-faint">из {goal} XP</p>
        </div>
      </div>
    </div>
  )
}

export function HeaderStreak({ days }: { days: number }) {
  return (
    <span className="inline-flex items-center gap-1.5 text-[12.5px] text-muted">
      <Flame size={14} strokeWidth={1.8} className="text-seal" />
      <span className="tabular-nums">{days}</span>
      <span className="hidden sm:inline">дн. подряд</span>
    </span>
  )
}

export function LevelChip({ level, className }: { level: Level; className?: string }) {
  return (
    <span
      className={cn(
        'inline-flex h-6 items-center rounded-full border border-line px-2 text-[10px] font-medium tracking-[0.12em] text-muted',
        className,
      )}
    >
      {level}
    </span>
  )
}

export function Stars({ count, size = 14, className }: { count: number; size?: number; className?: string }) {
  return (
    <span className={cn('inline-flex items-center gap-0.5', className)} aria-label={`${count} из 3 звёзд`}>
      {[0, 1, 2].map((index) => (
        <Star
          key={index}
          size={size}
          strokeWidth={1.5}
          className={index < count ? 'fill-seal text-seal' : 'text-line-strong'}
        />
      ))}
    </span>
  )
}

export function Progress({
  value,
  max,
  className,
  barClassName,
}: {
  value: number
  max: number
  className?: string
  barClassName?: string
}) {
  const width = max > 0 ? Math.min(100, (value / max) * 100) : 0
  return (
    <div className={cn('h-1.5 w-full overflow-hidden rounded-full bg-paper-deep', className)}>
      <div
        className={cn('h-full rounded-full bg-seal transition-[width] duration-500', barClassName)}
        style={{ width: `${width}%` }}
      />
    </div>
  )
}

export function EmptyState({
  title,
  text,
  children,
}: {
  title: string
  text: string
  children?: ReactNode
}) {
  return (
    <div className="panel flex flex-col items-center px-6 py-14 text-center">
      <p className="font-kr text-[22px] text-muted">여기까지</p>
      <h2 className="mt-3 text-[20px] font-medium">{title}</h2>
      <p className="mt-2 max-w-[42ch] text-[14px] text-muted">{text}</p>
      {children ? <div className="mt-6">{children}</div> : null}
    </div>
  )
}

export function Spinner({ className }: { className?: string }) {
  return (
    <span
      className={cn('inline-block h-5 w-5 animate-spin rounded-full border-2 border-line border-t-seal', className)}
      aria-label="Загрузка"
    />
  )
}
