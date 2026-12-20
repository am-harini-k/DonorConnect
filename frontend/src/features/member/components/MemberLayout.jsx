import { Suspense, useState } from 'react'
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { useAuth } from '../../auth/components/AuthContext'

const EASE = [0.22, 1, 0.36, 1]

const WORKSPACE_LINKS = [
  { label: 'Dashboard', to: '/dashboard', end: true },
  { label: 'Explore', to: '/dashboard/explore' },
  { label: 'My requests', to: '/dashboard/requests' },
  { label: 'My donations', to: '/dashboard/donations' },
  { label: 'Messages', to: '/dashboard/messages' },
  { label: 'Notifications', to: '/dashboard/notifications' },
  { label: 'Availability', to: '/dashboard/availability' },
  { label: 'My profile', to: '/dashboard/profile' },
  { label: 'Settings', to: '/dashboard/settings' },
]

export default function MemberLayout() {
  const { draft } = useAuth()
  const location = useLocation()
  const [sidebarOpen, setSidebarOpen] = useState(false)

  const shortArea = draft.area?.split(',')[0] || 'White Town'

  return (
    <div className="flex min-h-screen bg-white text-ink">
      {/* Desktop Sidebar (272px matching Figma U01–U20) */}
      <aside className="hidden w-[272px] shrink-0 flex-col justify-between border-r border-border bg-white lg:flex">
        <div>
          <div className="flex h-[92px] items-center px-[21px]">
            <Link to="/" className="flex items-center" aria-label="BloodFlow Home">
              <img
                src="/assets/brand/bloodflow-logo.svg"
                alt="BloodFlow"
                width={167}
                height={40}
                className="h-9 w-auto"
              />
            </Link>
          </div>

          <p className="px-[31px] pt-5 pb-3 text-[13px] font-bold tracking-[0.06em] text-muted uppercase">
            My Workspace
          </p>

          <nav className="space-y-1.5 px-4" aria-label="Member workspace">
            {WORKSPACE_LINKS.map((link) => (
              <NavLink
                key={link.to}
                to={link.to}
                end={link.end}
                className={({ isActive }) =>
                  `flex h-[46px] items-center rounded-[9px] px-[18px] text-[16px] transition-colors ${
                    isActive
                      ? 'bg-soft-crimson font-bold text-brand'
                      : 'font-medium text-muted hover:bg-surface hover:text-ink'
                  }`
                }
              >
                {link.label}
              </NavLink>
            ))}
          </nav>
        </div>

        <div className="border-t border-border px-[33px] py-6">
          <Link
            to="/settings/sign-out"
            className="text-[16px] font-semibold text-muted transition-colors hover:text-brand"
          >
            Sign out
          </Link>
        </div>
      </aside>

      {/* Mobile Drawer Sidebar */}
      <AnimatePresence>
        {sidebarOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-ink/40 lg:hidden"
            onClick={() => setSidebarOpen(false)}
          >
            <motion.aside
              initial={{ x: -280 }}
              animate={{ x: 0 }}
              exit={{ x: -280 }}
              transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
              className="flex h-full w-[272px] flex-col justify-between bg-white shadow-xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div>
                <div className="flex h-[76px] items-center justify-between border-b border-border px-5">
                  <Link to="/" onClick={() => setSidebarOpen(false)}>
                    <img
                      src="/assets/brand/bloodflow-logo.svg"
                      alt="BloodFlow"
                      width={150}
                      height={36}
                      className="h-8 w-auto"
                    />
                  </Link>
                  <button
                    type="button"
                    onClick={() => setSidebarOpen(false)}
                    className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-[8px] border border-border text-ink"
                    aria-label="Close sidebar"
                  >
                    ×
                  </button>
                </div>

                <p className="px-6 pt-5 pb-2 text-[12px] font-bold tracking-[0.06em] text-muted uppercase">
                  My Workspace
                </p>
                <nav className="space-y-1 px-3" aria-label="Mobile workspace">
                  {WORKSPACE_LINKS.map((link) => (
                    <NavLink
                      key={link.to}
                      to={link.to}
                      end={link.end}
                      onClick={() => setSidebarOpen(false)}
                      className={({ isActive }) =>
                        `flex h-[44px] items-center rounded-[9px] px-4 text-[15px] transition-colors ${
                          isActive
                            ? 'bg-soft-crimson font-bold text-brand'
                            : 'font-medium text-muted hover:bg-surface hover:text-ink'
                        }`
                      }
                    >
                      {link.label}
                    </NavLink>
                  ))}
                </nav>
              </div>

              <div className="border-t border-border px-6 py-5">
                <Link
                  to="/settings/sign-out"
                  onClick={() => setSidebarOpen(false)}
                  className="text-[15px] font-semibold text-muted hover:text-brand"
                >
                  Sign out
                </Link>
              </div>
            </motion.aside>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Bar */}
        <header className="flex h-[76px] shrink-0 items-center justify-between border-b border-border bg-white px-5 sm:px-8 lg:h-[92px] lg:px-14">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-[10px] border border-border text-ink hover:bg-surface lg:hidden"
              aria-label="Open workspace menu"
            >
              <span className="flex flex-col gap-1.5">
                <span className="block h-0.5 w-5 rounded bg-ink" />
                <span className="block h-0.5 w-5 rounded bg-ink" />
                <span className="block h-0.5 w-5 rounded bg-ink" />
              </span>
            </button>
            <p className="text-[16px] font-semibold text-muted">{shortArea}</p>
          </div>

          <Link
            to="/dashboard/profile"
            className="flex h-[44px] items-center justify-center rounded-[10px] bg-surface px-5 text-[15px] font-semibold text-ink transition-colors hover:bg-border/60 sm:w-[192px]"
          >
            {draft.fullName}
          </Link>
        </header>

        <div className="flex-1 overflow-x-clip px-5 py-8 sm:px-8 lg:px-14 lg:py-10">
          <div className="mx-auto max-w-[1056px]">
            <Suspense
              fallback={
                <div className="flex min-h-[30vh] items-center justify-center text-[15px] font-medium text-muted">
                  Loading…
                </div>
              }
            >
              <AnimatePresence mode="wait" initial={false}>
                <motion.div
                  key={location.pathname}
                  initial={{ opacity: 0, x: 18 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -12 }}
                  transition={{ duration: 0.2, ease: EASE }}
                >
                  <Outlet />
                </motion.div>
              </AnimatePresence>
            </Suspense>
          </div>
        </div>
      </div>
    </div>
  )
}
