import { ChartColumn, Home, Languages, Map, Trophy } from 'lucide-react'
import { Link, NavLink, Outlet } from 'react-router'

import { useLearner } from '../../lib/store'
import { cn } from '../lib/cx'
import { PageFade } from './PageFade'
import { HeaderStreak } from './ui'

const NAV = [
  { to: '/', label: 'Учёба', icon: Home, end: true },
  { to: '/path', label: 'Курс', icon: Map },
  { to: '/hangul', label: '한글', icon: Languages },
  { to: '/leagues', label: 'Лиги', icon: Trophy },
  { to: '/stats', label: 'Прогресс', icon: ChartColumn },
]

export function Shell() {
  const { state, username, user } = useLearner()
  const initial = (username || user?.email || 'Г').trim().charAt(0).toUpperCase()

  return (
    <div className="flex min-h-screen flex-col">
      <header className="sticky top-0 z-40 border-b border-line bg-paper/90 backdrop-blur-md">
        <div className="mx-auto flex h-[66px] max-w-[1080px] items-center justify-between gap-6 px-5 sm:px-8">
          <Link to="/" className="flex items-baseline gap-3" aria-label="한걸음, на главную">
            <span className="font-kr text-[25px] font-bold leading-none tracking-[-0.03em]">한걸음</span>
            <span className="hidden text-[10px] uppercase tracking-[0.22em] text-faint lg:inline">
              корейский с нуля
            </span>
          </Link>

          <nav className="hidden items-center gap-0.5 md:flex">
            {NAV.map(({ to, label, end }) => (
              <NavLink
                key={to}
                to={to}
                end={end}
                className={({ isActive }) =>
                  cn(
                    'inline-flex items-center gap-1.5 rounded-full px-3 py-2 text-[13px] transition active:scale-95',
                    isActive ? 'text-ink' : 'text-muted hover:bg-ink/[0.04] hover:text-ink',
                  )
                }
              >
                {({ isActive }) => (
                  <>
                    {label}
                    <span className={cn('h-1 w-1 rounded-full transition', isActive ? 'bg-seal' : 'bg-transparent')} />
                  </>
                )}
              </NavLink>
            ))}
          </nav>

          <div className="flex items-center gap-4">
            <HeaderStreak days={state.streak} />
            <Link
              to="/profile"
              className="grid h-9 w-9 place-items-center rounded-full border border-line-strong bg-surface text-[13px] font-medium transition hover:border-ink active:scale-95"
              aria-label="Профиль"
            >
              {initial}
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-[1080px] flex-1 px-5 pb-28 pt-8 sm:px-8 sm:pt-10 md:pb-16">
        <PageFade>
          <Outlet />
        </PageFade>
      </main>

      <footer className="mx-auto w-full max-w-[1080px] border-t border-line px-5 py-8 pb-28 text-[12px] leading-relaxed text-faint sm:px-8 md:pb-8">
        <p>
          한걸음 — «один шаг». Прогресс хранится на этом устройстве, а с аккаунтом синхронизируется между устройствами.
        </p>
      </footer>

      <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-paper/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md md:hidden">
        <div className="mx-auto grid max-w-md grid-cols-5">
          {NAV.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                cn(
                  'flex flex-col items-center gap-1 py-2.5 text-[10px] transition active:scale-95',
                  isActive ? 'text-seal' : 'text-muted',
                )
              }
            >
              <Icon size={19} strokeWidth={1.7} />
              {label}
            </NavLink>
          ))}
        </div>
      </nav>
    </div>
  )
}
