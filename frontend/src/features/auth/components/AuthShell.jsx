import { Link } from 'react-router-dom'

export default function AuthShell({
  eyebrow,
  title,
  subtitle,
  illustration,
  illustrationAlt,
  caption,
  children,
}) {
  return (
    <div className="bg-white">
      <div className="mx-auto max-w-[1440px] px-5 pt-10 pb-12 sm:px-8 lg:px-[90px] lg:pt-[74px] lg:pb-14">
        <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-12">
          {/* Left column: Header + Form card */}
          <div className="lg:col-span-5 xl:col-span-6">
            <p className="text-[13px] font-bold tracking-[0.08em] text-brand uppercase">
              {eyebrow}
            </p>
            <h1 className="mt-3 text-[32px] font-bold leading-tight text-ink sm:text-[39px]">
              {title}
            </h1>
            {subtitle && (
              <p className="mt-3.5 max-w-[558px] text-[17px] leading-[27px] text-muted sm:text-[18px]">
                {subtitle}
              </p>
            )}

            <div className="mt-8 rounded-[18px] border border-border bg-white p-6 sm:p-[25px] lg:max-w-[565px]">
              {children}
            </div>
          </div>

          {/* Right column: Original Figma illustration + centered caption */}
          <div className="flex flex-col items-center justify-center lg:col-span-7 xl:col-span-6">
            <img
              src={illustration}
              alt={illustrationAlt}
              className="h-auto max-h-[420px] w-full max-w-[580px] object-contain lg:max-h-[510px]"
            />
            {caption && (
              <p className="mt-5 max-w-[540px] text-center text-[19px] font-semibold leading-[30px] text-ink sm:text-[21px]">
                {caption}
              </p>
            )}
          </div>
        </div>

        {/* Subpage minimal footer */}
        <div className="mt-12 flex flex-col gap-4 border-t border-border pt-7 sm:flex-row sm:items-center sm:justify-between lg:mt-14">
          <p className="text-[14px] font-medium text-muted">
            BloodFlow &nbsp;&nbsp;/&nbsp;&nbsp; Demo data only
          </p>
          <Link
            to="/support"
            className="inline-flex items-center gap-2 text-[15px] font-semibold text-brand transition-colors hover:text-brand-hover"
          >
            <span>Get support</span>
            <span aria-hidden="true">→</span>
          </Link>
        </div>
      </div>
    </div>
  )
}
