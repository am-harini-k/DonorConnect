import { Link } from 'react-router-dom'

export default function PublicPageShell({
  eyebrow = 'BLOODFLOW',
  title,
  subtitle,
  children,
}) {
  return (
    <div className="bg-white">
      <div className="mx-auto max-w-[1440px] px-5 pt-10 pb-12 sm:px-8 lg:px-[90px] lg:pt-[74px] lg:pb-14">
        <p className="text-[13px] font-bold tracking-[0.08em] text-brand uppercase">
          {eyebrow}
        </p>
        <h1 className="mt-3 text-[32px] font-bold leading-tight text-ink sm:text-[39px]">
          {title}
        </h1>
        {subtitle && (
          <p className="mt-3.5 max-w-[990px] text-[17px] leading-[27px] text-muted sm:text-[18px]">
            {subtitle}
          </p>
        )}

        <div className="mt-10 lg:mt-[50px]">{children}</div>

        {/* Subpage minimal footer matching Figma P02–P13 */}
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
