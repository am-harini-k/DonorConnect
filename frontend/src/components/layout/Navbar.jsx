import { useState } from 'react'
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { useAuth } from '../../features/auth/components/AuthContext'

const ROUTE_LINKS = [
  { label: 'Find donors', to: '/donors' },
  { label: 'Nearby requests', to: '/requests' },
]

export default function Navbar() {
  const { isSignedIn, draft } = useAuth()
  const [mobileOpen, setMobileOpen] = useState(false)
  const location = useLocation()
  const navigate = useNavigate()

  const handleSectionScroll = (e, sectionId) => {
    e.preventDefault()
    setMobileOpen(false)

    const scrollToSection = () => {
      const target = document.getElementById(sectionId)
      if (target) {
        target.scrollIntoView({ behavior: 'smooth', block: 'start' })
      }
    }

    if (location.pathname !== '/') {
      navigate('/')
      window.setTimeout(scrollToSection, 340)
    } else {
      scrollToSection()
    }
  }

  return (
    <header className="sticky top-0 z-40 w-full border-b border-border bg-white/95 backdrop-blur-sm">
      <div className="mx-auto flex h-20 max-w-[1440px] items-center justify-between px-5 sm:px-8 lg:px-16">
        {/* Brand Logo (existing SVG asset) */}
        <Link
          to="/"
          onClick={() => {
            setMobileOpen(false)
            if (location.pathname === '/') {
              window.scrollTo({ top: 0, behavior: 'smooth' })
            }
          }}
          className="flex shrink-0 items-center rounded-md focus:outline-none focus-visible:ring-2 focus-visible:ring-brand"
          aria-label="BloodFlow Home"
        >
          <img
            src="/assets/brand/bloodflow-logo.svg"
            alt="BloodFlow"
            width={167}
            height={40}
            className="h-9 w-auto sm:h-10"
          />
        </Link>

        {/* Desktop Navigation */}
        <nav
          className="hidden items-center gap-7 lg:flex xl:gap-10"
          aria-label="Primary navigation"
        >
          {ROUTE_LINKS.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              className={({ isActive }) =>
                `text-[16px] font-medium transition-colors hover:text-brand ${
                  isActive ? 'font-semibold text-brand' : 'text-ink'
                }`
              }
            >
              {link.label}
            </NavLink>
          ))}
          <a
            href="/#how-it-works"
            onClick={(e) => handleSectionScroll(e, 'how-it-works')}
            className="cursor-pointer text-[16px] font-medium text-ink transition-colors hover:text-brand"
          >
            How it works
          </a>
          <NavLink
            to="/about"
            className={({ isActive }) =>
              `text-[16px] font-medium transition-colors hover:text-brand ${
                isActive ? 'font-semibold text-brand' : 'text-ink'
              }`
            }
          >
            About
          </NavLink>
          <a
            href="/#faq"
            onClick={(e) => handleSectionScroll(e, 'faq')}
            className="cursor-pointer text-[16px] font-medium text-ink transition-colors hover:text-brand"
          >
            FAQ
          </a>
        </nav>

        {/* Desktop Actions */}
        <div className="hidden items-center gap-6 lg:flex">
          {isSignedIn ? (
            <>
              <Link
                to="/dashboard/profile"
                className="text-[16px] font-semibold text-ink transition-colors hover:text-brand"
              >
                {draft.fullName}
              </Link>
              <Link
                to="/dashboard"
                className="flex h-[46px] items-center justify-center rounded-[10px] bg-brand px-6 text-[15px] font-semibold text-white transition-colors hover:bg-brand-hover active:bg-brand-active"
              >
                Dashboard
              </Link>
            </>
          ) : (
            <>
              <Link
                to="/sign-in"
                state={{ from: location.pathname + location.search }}
                className="text-[16px] font-semibold text-ink transition-colors hover:text-brand"
              >
                Sign in
              </Link>
              <Link
                to="/register"
                state={{ from: location.pathname + location.search }}
                className="flex h-[46px] w-[138px] items-center justify-center rounded-[10px] bg-brand text-[15px] font-semibold text-white transition-colors hover:bg-brand-hover active:bg-brand-active"
              >
                Register
              </Link>
            </>
          )}
        </div>

        {/* Mobile / Tablet Menu Button */}
        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-[10px] border border-border text-ink transition-colors hover:bg-surface lg:hidden"
          aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
          aria-expanded={mobileOpen}
        >
          <span className="flex flex-col gap-1.5">
            <span
              className={`block h-0.5 w-5 rounded bg-ink transition-transform duration-200 ${
                mobileOpen ? 'translate-y-2 rotate-45' : ''
              }`}
            />
            <span
              className={`block h-0.5 w-5 rounded bg-ink transition-opacity duration-200 ${
                mobileOpen ? 'opacity-0' : ''
              }`}
            />
            <span
              className={`block h-0.5 w-5 rounded bg-ink transition-transform duration-200 ${
                mobileOpen ? '-translate-y-2 -rotate-45' : ''
              }`}
            />
          </span>
        </button>
      </div>

      {/* Mobile Navigation Drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.22, ease: 'easeInOut' }}
            className="overflow-hidden border-t border-border bg-white lg:hidden"
          >
            <nav
              className="flex flex-col gap-1 px-5 py-4 sm:px-8"
              aria-label="Mobile navigation"
            >
              {ROUTE_LINKS.map((link) => (
                <NavLink
                  key={link.to}
                  to={link.to}
                  onClick={() => setMobileOpen(false)}
                  className={({ isActive }) =>
                    `rounded-[10px] px-3 py-3 text-[16px] font-medium transition-colors hover:bg-surface hover:text-brand ${
                      isActive ? 'bg-soft-crimson font-semibold text-brand' : 'text-ink'
                    }`
                  }
                >
                  {link.label}
                </NavLink>
              ))}
              <a
                href="/#how-it-works"
                onClick={(e) => handleSectionScroll(e, 'how-it-works')}
                className="rounded-[10px] px-3 py-3 text-[16px] font-medium text-ink transition-colors hover:bg-surface hover:text-brand"
              >
                How it works
              </a>
              <NavLink
                to="/about"
                onClick={() => setMobileOpen(false)}
                className={({ isActive }) =>
                  `rounded-[10px] px-3 py-3 text-[16px] font-medium transition-colors hover:bg-surface hover:text-brand ${
                    isActive ? 'bg-soft-crimson font-semibold text-brand' : 'text-ink'
                  }`
                }
              >
                About
              </NavLink>
              <a
                href="/#faq"
                onClick={(e) => handleSectionScroll(e, 'faq')}
                className="rounded-[10px] px-3 py-3 text-[16px] font-medium text-ink transition-colors hover:bg-surface hover:text-brand"
              >
                FAQ
              </a>
              <div className="mt-3 flex flex-col gap-3 border-t border-border pt-4 sm:flex-row">
                {isSignedIn ? (
                  <>
                    <Link
                      to="/dashboard/profile"
                      onClick={() => setMobileOpen(false)}
                      className="flex h-[46px] flex-1 items-center justify-center rounded-[10px] border border-border bg-white text-[15px] font-semibold text-ink transition-colors hover:bg-surface"
                    >
                      {draft.fullName}
                    </Link>
                    <Link
                      to="/dashboard"
                      onClick={() => setMobileOpen(false)}
                      className="flex h-[46px] flex-1 items-center justify-center rounded-[10px] bg-brand text-[15px] font-semibold text-white transition-colors hover:bg-brand-hover active:bg-brand-active"
                    >
                      Dashboard
                    </Link>
                  </>
                ) : (
                  <>
                    <Link
                      to="/sign-in"
                      state={{ from: location.pathname + location.search }}
                      onClick={() => setMobileOpen(false)}
                      className="flex h-[46px] flex-1 items-center justify-center rounded-[10px] border border-border bg-white text-[15px] font-semibold text-ink transition-colors hover:bg-surface"
                    >
                      Sign in
                    </Link>
                    <Link
                      to="/register"
                      state={{ from: location.pathname + location.search }}
                      onClick={() => setMobileOpen(false)}
                      className="flex h-[46px] flex-1 items-center justify-center rounded-[10px] bg-brand text-[15px] font-semibold text-white transition-colors hover:bg-brand-hover active:bg-brand-active"
                    >
                      Register
                    </Link>
                  </>
                )}
              </div>
            </nav>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  )
}
