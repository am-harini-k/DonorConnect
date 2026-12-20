import { Link } from 'react-router-dom'

const FOOTER_LINKS = [
  { label: 'How it works', to: '/how-it-works' },
  { label: 'About', to: '/about' },
  { label: 'Privacy', to: '/privacy' },
  { label: 'Support', to: '/support' },
  { label: 'Staff sign in', to: '/staff-sign-in' },
]

export default function Footer({ onActionNotice }) {
  return (
    <footer className="bg-ink text-white">
      <div className="mx-auto max-w-[1440px] px-5 py-14 sm:px-8 lg:min-h-[320px] lg:px-20 lg:pt-[69px] lg:pb-14">
        <div className="flex flex-col gap-10 lg:flex-row lg:items-start lg:justify-between">
          {/* Brand summary */}
          <div>
            <p className="text-[30px] font-bold leading-tight text-white sm:text-[32px]">
              BloodFlow
            </p>
            <p className="mt-4 text-[16px] font-medium text-border">
              Local blood donation coordination
            </p>
          </div>

          {/* Links */}
          <nav
            className="flex flex-wrap gap-x-10 gap-y-4 lg:mt-4 lg:gap-x-14"
            aria-label="Footer navigation"
          >
            {FOOTER_LINKS.map((link) =>
              link.action ? (
                <button
                  key={link.label}
                  type="button"
                  onClick={() =>
                    onActionNotice?.(
                      'Hospital staff sign in is part of the next phase (authentication disabled in this preview).'
                    )
                  }
                  className="cursor-pointer text-[16px] font-semibold text-white transition-colors hover:text-soft-crimson"
                >
                  {link.label}
                </button>
              ) : (
                <Link
                  key={link.label}
                  to={link.to}
                  className="text-[16px] font-semibold text-white transition-colors hover:text-soft-crimson"
                >
                  {link.label}
                </Link>
              )
            )}
          </nav>
        </div>

        {/* Bottom row */}
        <div className="mt-14 flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between lg:mt-[92px]">
          <p className="max-w-2xl text-[14px] font-medium text-border sm:text-[15px]">
            Demonstration data only. For urgent medical care, contact your local
            emergency service.
          </p>

          <Link
            to="/states"
            className="flex h-[50px] w-full shrink-0 items-center justify-center rounded-[10px] border border-border bg-white px-6 text-[15px] font-semibold text-ink transition-colors hover:bg-surface active:bg-border/40 sm:w-[219px]"
          >
            Prototype guide
          </Link>
        </div>
      </div>
    </footer>
  )
}
