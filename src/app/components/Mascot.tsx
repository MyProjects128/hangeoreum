import { useEffect, useState } from 'react'

import { onKoreanSpeaking } from '../../lib/speech'
import { mascotName } from '../../shared/mascot'
import { cn } from '../lib/cx'

const TYPE_MS = 24

function prefersReducedMotion(): boolean {
  return typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

/**
 * Чамсэ — воробей курса. Реплика печатается в облачке, клюв стучит в такт словам,
 * иногда птица приподнимает крыло, объясняя мысль, и поворачивается к читателю.
 * Русских реплик вслух нет: звучит только корейский, и клюв повторяет его.
 */
export function Mascot({
  text,
  size = 92,
  className,
}: {
  text: string
  size?: number
  className?: string
}) {
  const [shown, setShown] = useState(0)
  const [mouthing, setMouthing] = useState(false)
  const [gesturing, setGesturing] = useState(false)
  const [facing, setFacing] = useState(false)
  const talking = shown < text.length

  useEffect(() => {
    setShown(0)
    let index = 0
    let timer = 0
    const step = () => {
      index += 1
      setShown(index)
      if (index < text.length) timer = window.setTimeout(step, TYPE_MS)
    }
    timer = window.setTimeout(step, TYPE_MS)
    return () => window.clearTimeout(timer)
  }, [text])

  useEffect(() => onKoreanSpeaking(setMouthing), [])

  // Жесты и взгляд на читателя — не по таймеру кадра, а редкими живыми всплесками.
  useEffect(() => {
    if (prefersReducedMotion()) return
    let alive = true
    const timers = new Set<number>()
    const later = (fn: () => void, ms: number) => {
      const id = window.setTimeout(() => {
        timers.delete(id)
        if (alive) fn()
      }, ms)
      timers.add(id)
    }
    const gesture = (delay: number) =>
      later(() => {
        setGesturing(true)
        later(() => setGesturing(false), 1500)
        gesture(7000 + Math.random() * 5000)
      }, delay)
    const gaze = (delay: number) =>
      later(() => {
        setFacing(true)
        later(() => setFacing(false), 2800)
        gaze(9000 + Math.random() * 7000)
      }, delay)
    gesture(2400)
    gaze(4600)
    return () => {
      alive = false
      timers.forEach((id) => window.clearTimeout(id))
      timers.clear()
      setGesturing(false)
      setFacing(false)
    }
  }, [])

  return (
    <div className={cn('flex items-end gap-2.5 text-left sm:gap-3', className)}>
      <Sparrow size={size} talking={talking} mouthing={mouthing} gesturing={gesturing} facing={facing} />
      <div className="mascot-bubble relative mb-1.5 min-w-0 flex-1 rounded-2xl rounded-bl-md border border-line bg-surface px-3.5 py-2.5 shadow-[0_2px_10px_rgb(28_26_22_/_0.05)] sm:px-4">
        <span
          aria-hidden
          className="absolute -left-[5px] bottom-4 h-2.5 w-2.5 rotate-45 border-b border-l border-line bg-surface"
        />
        <p className="text-[9.5px] font-medium uppercase tracking-[0.2em] text-faint">{mascotName}</p>
        <div className="relative mt-1 text-[13px] leading-snug sm:text-[13.5px]">
          <p className="invisible" aria-hidden>
            {text}
          </p>
          <p className="absolute inset-0" aria-hidden>
            {text.slice(0, shown)}
            {talking ? (
              <span className="mascot-caret ml-0.5 inline-block h-[11px] w-[2px] translate-y-[1px] rounded-full bg-seal align-baseline" />
            ) : null}
          </p>
        </div>
        <span className="sr-only">{text}</span>
      </div>
    </div>
  )
}

function Sparrow({
  size,
  talking,
  mouthing,
  gesturing,
  facing,
}: {
  size: number
  talking: boolean
  mouthing: boolean
  gesturing: boolean
  facing: boolean
}) {
  return (
    <span
      aria-hidden
      className={cn(
        'mascot shrink-0',
        talking && 'is-talking',
        mouthing && 'is-mouthing',
        gesturing && 'is-gesturing',
        facing && 'is-facing',
      )}
      style={{ width: size, height: size }}
    >
      <svg viewBox="0 0 136 140" className="h-full w-full overflow-visible">
        <ellipse cx="68" cy="126" rx="27" ry="5" fill="var(--color-ink)" opacity="0.08" />

        <g className="mascot-body">
          {/* хвост */}
          <g className="mascot-tail">
            <path
              d="M44 84 10 66 26 92 12 100 48 104Z"
              fill="#c8a870"
              stroke="#6a5940"
              strokeWidth="2.2"
              strokeLinejoin="round"
            />
            <path
              d="M30 78 16 72M28 90 14 88M32 99 20 100"
              stroke="#6a5940"
              strokeWidth="1.4"
              strokeLinecap="round"
              opacity="0.45"
            />
          </g>

          {/* лапки */}
          <path d="M60 112v9M76 112v9" stroke="#c19a49" strokeWidth="3" strokeLinecap="round" />
          <path
            d="M55 122l10-1M55 126l10 2M71 122l10-1M71 126l10 2"
            stroke="#c19a49"
            strokeWidth="2.4"
            strokeLinecap="round"
          />

          {/* тело */}
          <ellipse
            cx="68"
            cy="88"
            rx="33"
            ry="30"
            fill="#e3c79b"
            stroke="#6a5940"
            strokeWidth="2.4"
          />
          <ellipse cx="74" cy="94" rx="20" ry="21" fill="#f6ecd8" />

          {/* крыло */}
          <g className="mascot-wing">
            <ellipse
              cx="51"
              cy="90"
              rx="15.5"
              ry="19"
              fill="#c9a86f"
              stroke="#6a5940"
              strokeWidth="2.2"
              transform="rotate(-12 51 90)"
            />
            <path
              d="M42 88q11 7 19 3M43 96q10 6 17 2"
              stroke="#8f7443"
              strokeWidth="1.6"
              strokeLinecap="round"
              fill="none"
            />
          </g>

          {/* шарф */}
          <path
            d="M48 70q26 13 52 1l3 10q-29 13-58 0z"
            fill="var(--color-seal)"
            stroke="#7d2f1f"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <path
            d="M57 79l-6 22q7 2 10-2l4-18z"
            fill="var(--color-seal-deep)"
            stroke="#7d2f1f"
            strokeWidth="2"
            strokeLinejoin="round"
          />

          {/* голова в профиль */}
          <g className="mascot-head mascot-head--side">
            <circle cx="75" cy="46" r="26" fill="#e3c79b" stroke="#6a5940" strokeWidth="2.4" />
            <path d="M52 33a26 26 0 0 1 46 0a31 22 0 0 0-46 0z" fill="#cbaa72" />
            <path
              d="M64 23q-3-10 6-12q3 8-2 11z"
              fill="#cbaa72"
              stroke="#6a5940"
              strokeWidth="1.8"
              strokeLinejoin="round"
            />
            <path
              d="M80 21q3-10 11-7q-2 7-7 9z"
              fill="#cbaa72"
              stroke="#6a5940"
              strokeWidth="1.8"
              strokeLinejoin="round"
            />

            <circle cx="89" cy="58" r="5.5" fill="var(--color-seal)" opacity="0.28" />

            <g className="mascot-eye">
              <circle cx="85" cy="44" r="3.8" fill="#241f18" />
              <circle cx="86.3" cy="42.6" r="1.2" fill="#fffdf8" />
            </g>

            <path
              d="M96 50q17 2 18 6-1 4-18 5z"
              fill="#d9a94a"
              stroke="#6a5940"
              strokeWidth="2"
              strokeLinejoin="round"
            />
            <g className="mascot-beak">
              <path
                d="M95 60q13 0 13 4-4 7-13 3z"
                fill="#b9862f"
                stroke="#6a5940"
                strokeWidth="2"
                strokeLinejoin="round"
              />
            </g>
          </g>

          {/* голова анфас: птица поворачивается к читателю */}
          <g className="mascot-head mascot-head--front">
            <circle cx="75" cy="45" r="26" fill="#e3c79b" stroke="#6a5940" strokeWidth="2.4" />
            <path d="M51 33a26 26 0 0 1 48 0a32 21 0 0 0-48 0z" fill="#cbaa72" />
            <path
              d="M63 22q-4-10 5-13q4 8 0 12z"
              fill="#cbaa72"
              stroke="#6a5940"
              strokeWidth="1.8"
              strokeLinejoin="round"
            />
            <path
              d="M80 21q4-9 11-6q-3 7-8 9z"
              fill="#cbaa72"
              stroke="#6a5940"
              strokeWidth="1.8"
              strokeLinejoin="round"
            />

            <circle cx="57" cy="53" r="4.6" fill="var(--color-seal)" opacity="0.24" />
            <circle cx="93" cy="53" r="4.6" fill="var(--color-seal)" opacity="0.24" />

            <g className="mascot-eye">
              <circle cx="66" cy="43" r="3.6" fill="#241f18" />
              <circle cx="67.2" cy="41.7" r="1.1" fill="#fffdf8" />
              <circle cx="84" cy="43" r="3.6" fill="#241f18" />
              <circle cx="85.2" cy="41.7" r="1.1" fill="#fffdf8" />
            </g>

            <path
              d="M66 52q9-4 18 0l-9 7z"
              fill="#d9a94a"
              stroke="#6a5940"
              strokeWidth="2"
              strokeLinejoin="round"
            />
            <g className="mascot-beak">
              <path
                d="M66 55q9 5 18 0q-3 7-9 8q-6-1-9-8z"
                fill="#b9862f"
                stroke="#6a5940"
                strokeWidth="2"
                strokeLinejoin="round"
              />
            </g>
          </g>
        </g>

        {talking || mouthing ? (
          <g className="mascot-spark" stroke="var(--color-seal)" strokeWidth="2" strokeLinecap="round" fill="none">
            <path d="M119 40q6-2 6-8M118 52q7 1 10-3" />
          </g>
        ) : null}
      </svg>
    </span>
  )
}
