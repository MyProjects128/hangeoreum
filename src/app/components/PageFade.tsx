import { useLayoutEffect, useRef, type ReactNode } from 'react'
import { useLocation } from 'react-router'

const EASE_SOFT = 'cubic-bezier(0.22, 0.61, 0.36, 1)'
const DURATION = 240

/**
 * Softens a route change without remounting the page: the wrapper stays the
 * same DOM node, and only a short Web Animations fade-and-rise replays.
 * Because there is no `key`, component state inside the page survives
 * navigations that keep it mounted, and nothing is torn down per route change.
 */
export function PageFade({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null)
  const { pathname } = useLocation()

  useLayoutEffect(() => {
    const node = ref.current
    if (!node) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const animation = node.animate(
      [
        { opacity: 0, transform: 'translate3d(0, 8px, 0)' },
        { opacity: 1, transform: 'translate3d(0, 0, 0)' },
      ],
      { duration: DURATION, easing: EASE_SOFT, fill: 'both' },
    )
    return () => animation.cancel()
  }, [pathname])

  return <div ref={ref}>{children}</div>
}
