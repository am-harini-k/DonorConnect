import { Suspense, useEffect, useRef, useState } from 'react'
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
]

const PROFILE_MENU_LINKS = [
  { label: 'My profile', to: '/dashboard/profile' },
  { label: 'Availability', to: '/dashboard/availability' },
  { label: 'Settings', to: '/dashboard/settings' },
]

export default function MemberLayout() {
  const { draft } = useAuth()
  const location = useLocation()
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [profileOpen, setProfileOpen] = useState(false)
  const profileRef = useRef(null)

  const displayName = draft.fullName || 'Account'

  // Close profile dropdown on outside click
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (profileRef.current && !profileRef.current.contains(e.target)) {
        setProfileOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  // Close dropdown on route change
  useEffect(() => {
    setProfileOpen(false)
  }, [location.pathname])

  return (
    <div className="flex h-screen overflow-hidden bg-white text-ink">
      {/* Persistent Fixed Desktop Sidebar */}
      <aside className="hidden w-[256px] shrink-0 flex-col justify-between overflow-y-auto border-r border-border bg-white lg:flex">
        <div>
          <div className="flex h-[80px] shrink-0 items-center px-[21px]">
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

          <p className="px-[28px] pt-5 pb-3 text-[12px] font-bold tracking-[0.08em] text-muted uppercase">
            My Workspace
          </p>

          <nav className="space-y-1.5 px-4" aria-label="Member workspace">
            {WORKSPACE_LINKS.map((link) => (
              <NavLink
                key={link.to}
                to={link.to}
                end={link.end}
                className={({ isActive }) =>
                  `flex h-[46px] items-center rounded-[9px] px-[18px] text-[15px] transition-colors ${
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

        <div className="shrink-0 border-t border-border px-[28px] py-5">
          <Link
            to="/settings/sign-out"
            className="text-[15px] font-semibold text-muted transition-colors hover:text-brand"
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
              initial={{ x: -272 }}
              animate={{ x: 0 }}
              exit={{ x: -272 }}
              transition={{ duration: 0.22, ease: EASE }}
              className="flex h-full w-[264px] flex-col justify-between bg-white shadow-xl"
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

      {/* Main Content Area: Fixed Header + Independently Scrollable Body */}
      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        <header className="flex h-[76px] shrink-0 items-center justify-between border-b border-border bg-white px-5 sm:px-8 lg:h-[80px] lg:px-14">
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
          </div>

          <div className="flex items-center gap-3">
            {/* Notifications bell in top bar */}
            <Link
              to="/dashboard/notifications"
              aria-label="Notifications"
              className={`relative flex size-[42px] items-center justify-center rounded-[10px] border transition-colors ${
                location.pathname === '/dashboard/notifications'
                  ? 'border-brand/30 bg-soft-crimson text-brand'
                  : 'border-border bg-white text-ink hover:bg-surface'
              }`}
            >
              <svg
                className="size-5"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
                <path d="M13.73 21a2 2 0 0 1-3.46 0" />
              </svg>
              <span
                className="absolute top-2.5 right-2.5 size-2 rounded-full bg-brand"
                aria-hidden="true"
              />
            </Link>

            {/* Profile dropdown menu */}
            <div ref={profileRef} className="relative">
              <button
                type="button"
                onClick={() => setProfileOpen((prev) => !prev)}
                aria-expanded={profileOpen}
                aria-haspopup="menu"
                className="flex h-[42px] cursor-pointer items-center gap-2.5 rounded-[10px] border border-border bg-white px-3.5 text-[14px] font-semibold text-ink transition-colors hover:bg-surface sm:px-4"
              >
                <span className="flex size-6 items-center justify-center rounded-full bg-soft-crimson text-[12px] font-bold text-brand uppercase">
                  {displayName.charAt(0)}
                </span>
                <span className="hidden max-w-[140px] truncate sm:inline">
                  {displayName}
                </span>
                <svg
                  className={`size-4 text-muted transition-transform ${
                    profileOpen ? 'rotate-180' : ''
                  }`}
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <polyline points="6 9 12 15 18 9" />
                </svg>
              </button>

              <AnimatePresence>
                {profileOpen && (
                  <motion.div
                    role="menu"
                    initial={{ opacity: 0, y: 6, scale: 0.98 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 6, scale: 0.98 }}
                    transition={{ duration: 0.16, ease: EASE }}
                    className="absolute right-0 z-40 mt-2 w-56 overflow-hidden rounded-[12px] border border-border bg-white py-1.5 shadow-lg"
                  >
                    <div className="border-b border-border px-4 py-2.5">
                      <p className="truncate text-[14px] font-bold text-ink">
                        {displayName}
                      </p>
                      {draft.email && (
                        <p className="truncate text-[12px] text-muted">
                          {draft.email}
                        </p>
                      )}
                    </div>

                    <div className="py-1">
                      {PROFILE_MENU_LINKS.map((item) => (
                        <Link
                          key={item.to}
                          to={item.to}
                          role="menuitem"
                          onClick={() => setProfileOpen(false)}
                          className="flex items-center px-4 py-2.5 text-[14px] font-medium text-ink transition-colors hover:bg-surface hover:text-brand"
                        >
                          {item.label}
                        </Link>
                      ))}
                    </div>

                    <div className="border-t border-border pt-1">
                      <Link
                        to="/settings/sign-out"
                        role="menuitem"
                        onClick={() => setProfileOpen(false)}
                        className="flex items-center px-4 py-2.5 text-[14px] font-semibold text-brand transition-colors hover:bg-soft-crimson"
                      >
                        Sign out
                      </Link>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        </header>

        <div className="flex-1 overflow-y-auto overflow-x-clip px-5 py-8 sm:px-8 lg:px-14 lg:py-10">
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
