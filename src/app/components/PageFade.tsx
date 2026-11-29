import type { ReactNode } from 'react'
import { useLocation } from 'react-router'

/**
 * Replays a short fade-and-rise whenever the route changes.
 * The key is React Router's location key, so it also covers
 * `/lesson/:id` when only the parameter changes.
 */
export function PageFade({ children }: { children: ReactNode }) {
  const location = useLocation()
  return (
    <div key={location.key} className="page-enter">
      {children}
    </div>
  )
}
