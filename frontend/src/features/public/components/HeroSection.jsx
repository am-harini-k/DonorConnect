import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import HeroVideo from './HeroVideo'

const EASE = [0.22, 1, 0.36, 1]

export default function HeroSection() {
  return (
    <section
      id="top"
      className="relative overflow-hidden bg-white md:min-h-[clamp(560px,calc(100svh-80px),720px)]"
      aria-labelledby="hero-heading"
    >
      {/* Desktop & Tablet: background video anchored inside the 1440px page container */}
      <div className="pointer-events-none hidden md:block md:absolute md:inset-0 md:z-0">
        <div className="relative mx-auto h-full w-full max-w-[1440px] overflow-hidden">
          <div className="absolute inset-y-0 right-0 left-[22%] lg:left-[30%]">
            <HeroVideo className="relative h-full w-full" />
            {/* Smooth left-edge blend into white so red cells never crowd text or buttons */}
            <div
              className="absolute inset-y-0 left-0 w-[34%] bg-gradient-to-r from-white via-white/85 to-transparent"
              aria-hidden="true"
            />
          </div>
          {/* Subtle right-side white fade so zooming out beyond 1440px never shows a hard edge */}
          <div
            className="absolute inset-y-0 right-0 w-[8%] bg-gradient-to-l from-white to-transparent"
            aria-hidden="true"
          />
        </div>
      </div>

      {/* Hero Content (always above video via z-10) */}
      <div className="relative z-10 mx-auto flex max-w-[1440px] flex-col items-start px-5 pt-12 pb-6 sm:px-8 md:min-h-[clamp(560px,calc(100svh-80px),720px)] md:justify-center md:py-16 lg:px-20 lg:py-20">
        <motion.div
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.45, ease: EASE }}
          className="flex w-full max-w-[580px] flex-col items-start"
        >
          <p className="text-[12px] font-bold tracking-[0.28em] text-brand uppercase sm:text-[13px]">
            Blood Donation Network
          </p>

          <h1
            id="hero-heading"
            className="mt-5 text-[42px] font-bold leading-[1.12] tracking-[-0.02em] text-ink sm:text-[54px] lg:text-[64px]"
          >
            <span className="block">A drop you give.</span>
            <span className="block text-brand">A life you touch.</span>
          </h1>

          <p className="mt-6 max-w-[535px] text-[18px] leading-[1.5] text-muted sm:text-[21px] sm:leading-[31px]">
            Find nearby blood donors or respond to a hospital request within 5 km
            of you.
          </p>

          <div className="mt-9 flex w-full flex-col gap-4 sm:w-auto sm:flex-row">
            <Link
              to="/donors"
              className="flex h-[58px] w-full items-center justify-center rounded-[10px] bg-brand px-8 text-[15px] font-semibold text-white transition-colors hover:bg-brand-hover active:bg-brand-active sm:w-[200px]"
            >
              I need blood
            </Link>
            <Link
              to="/requests"
              className="flex h-[58px] w-full items-center justify-center rounded-[10px] border border-border bg-white px-8 text-[15px] font-semibold text-ink transition-colors hover:border-ink/30 hover:bg-surface active:bg-border/40 sm:w-[210px]"
            >
              I want to donate
            </Link>
          </div>

          <p className="mt-7 flex flex-wrap items-center gap-x-3 gap-y-1 text-[14px] font-medium text-verified sm:text-[15px]">
            <span>Hospital verification</span>
            <span aria-hidden="true">•</span>
            <span>Contact shared only with consent</span>
          </p>
        </motion.div>
      </div>

      {/* Mobile: clean blood flow video below primary text & buttons */}
      <div className="relative z-0 w-full overflow-hidden md:hidden">
        <HeroVideo className="relative aspect-[17/7] w-full" />
      </div>
    </section>
  )
}
