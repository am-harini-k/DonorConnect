import { Suspense, useState } from 'react'
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'

const EASE = [0.22, 1, 0.36, 1]

const STAFF_LINKS = [
  { label: 'Overview', to: '/hospital', end: true },
  { label: 'Verification', to: '/hospital/queue' },
  { label: 'Coordination', to: '/hospital/coordination' },
  { label: 'Requests', to: '/hospital/requests' },
  { label: 'Donors', to: '/hospital/donors' },
  { label: 'Hospitals', to: '/hospital/hospitals' },
  { label: 'Alerts', to: '/hospital/alerts' },
  { label: 'Staff access', to: '/hospital/staff' },
  { label: 'Analytics', to: '/hospital/analytics' },
  { label: 'Audit log', to: '/hospital/audit' },
  { label: 'Settings', to: '/hospital/settings' },
]

export default function HospitalLayout() {
  const location = useLocation()
  const [open, setOpen] = useState(false)

  return (
    <div className="flex h-screen overflow-hidden bg-white text-ink">
      {/* Persistent Fixed Desktop Sidebar (272px matching Figma S01–S16) */}
      <aside className="hidden w-[272px] shrink-0 flex-col justify-between overflow-y-auto border-r border-border bg-white lg:flex">
        <div>
          <div className="flex h-[92px] shrink-0 items-center px-[21px]">
            <Link to="/" aria-label="BloodFlow Home">
              <img
                src="/assets/brand/bloodflow-logo.svg"
                alt="BloodFlow"
                width={167}
                height={40}
                className="h-9 w-auto"
              />
            </Link>
          </div>
          <p className="px-[31px] pt-4 pb-3 text-[13px] font-bold tracking-[0.06em] text-muted uppercase">
            Hospital Staff
          </p>
          <nav className="space-y-1 px-4 pb-6" aria-label="Hospital navigation">
            {STAFF_LINKS.map((link) => (
              <NavLink
                key={link.to}
                to={link.to}
                end={link.end}
                className={({ isActive }) =>
                  `flex h-[44px] items-center rounded-[9px] px-[18px] text-[15px] transition-colors ${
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

        <div className="shrink-0 border-t border-border px-[33px] py-5">
          <Link
            to="/staff-sign-in"
            className="text-[15px] font-semibold text-muted transition-colors hover:text-brand"
          >
            Sign out
          </Link>
        </div>
      </aside>

      {/* Mobile Drawer Sidebar */}
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-ink/40 lg:hidden"
            onClick={() => setOpen(false)}
          >
            <motion.aside
              initial={{ x: -280 }}
              animate={{ x: 0 }}
              exit={{ x: -280 }}
              transition={{ duration: 0.22, ease: EASE }}
              className="flex h-full w-[272px] flex-col justify-between overflow-y-auto bg-white shadow-xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div>
                <div className="flex h-[76px] items-center justify-between border-b border-border px-5">
                  <Link to="/" onClick={() => setOpen(false)}>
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
                    onClick={() => setOpen(false)}
                    className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-[8px] border border-border"
                    aria-label="Close staff menu"
                  >
                    ×
                  </button>
                </div>
                <p className="px-6 pt-5 pb-2 text-[12px] font-bold tracking-[0.06em] text-muted uppercase">
                  Hospital Staff
                </p>
                <nav className="space-y-1 p-3">
                  {STAFF_LINKS.map((link) => (
                    <NavLink
                      key={link.to}
                      to={link.to}
                      end={link.end}
                      onClick={() => setOpen(false)}
                      className={({ isActive }) =>
                        `flex h-[42px] items-center rounded-[9px] px-4 text-[15px] ${
                          isActive
                            ? 'bg-soft-crimson font-bold text-brand'
                            : 'font-medium text-muted hover:bg-surface'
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
                  to="/staff-sign-in"
                  onClick={() => setOpen(false)}
                  className="text-[15px] font-semibold text-muted hover:text-brand"
                >
                  Sign out
                </Link>
              </div>
            </motion.aside>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Right Column: Fixed Header + Independently Scrollable Main Content */}
      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        <header className="flex h-[76px] shrink-0 items-center justify-between border-b border-border bg-white px-5 sm:px-8 lg:h-[92px] lg:px-14">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setOpen(true)}
              className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-[10px] border border-border lg:hidden"
              aria-label="Open staff menu"
            >
              <span className="flex flex-col gap-1.5">
                <span className="block h-0.5 w-5 rounded bg-ink" />
                <span className="block h-0.5 w-5 rounded bg-ink" />
                <span className="block h-0.5 w-5 rounded bg-ink" />
              </span>
            </button>
            <p className="truncate text-[16px] font-semibold text-muted">
              Bayview Hospital &nbsp;&nbsp;/&nbsp;&nbsp; Operations
            </p>
          </div>
          <Link
            to="/hospital/staff"
            className="flex h-[46px] shrink-0 items-center justify-center rounded-[10px] bg-surface px-5 text-[15px] font-semibold text-ink transition-colors hover:bg-border/60"
          >
            Staff &nbsp;/&nbsp; Priya S.
          </Link>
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
