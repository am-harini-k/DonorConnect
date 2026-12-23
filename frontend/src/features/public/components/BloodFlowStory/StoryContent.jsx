import { AnimatePresence, motion } from 'framer-motion'
import { Link } from 'react-router-dom'

const EASE = [0.22, 1, 0.36, 1]

export const STORY_STAGES = [
  {
    id: 'blood-flow',
    number: '01',
    range: [0, 47],
    label: 'Blood Flow',
    eyebrow: 'BLOOD DONATION NETWORK',
    headingLines: ['A drop you give.', 'A life you touch.'],
    accentSecondLine: true,
    description:
      'Find nearby blood donors or respond to a hospital request within 5 km of you.',
    showHeroActions: true,
  },
  {
    id: 'hospital-connection',
    number: '02',
    range: [48, 99],
    label: 'Hospital Connection',
    headingLines: ['Connected hospitals.', 'Coordinated care.'],
    accentSecondLine: true,
    description:
      'Hospital teams can coordinate blood requests and help connect patients with available donors.',
  },
  {
    id: 'donor-network',
    number: '03',
    range: [100, 189],
    label: 'Donor Network',
    headingLines: ['Help within 5 km.'],
    accentSecondLine: false,
    description:
      'Discover nearby blood requirements and connect with donors who choose to respond.',
  },
  {
    id: 'blood-donation',
    number: '04',
    range: [190, 289],
    label: 'Blood Donation',
    headingLines: ['Many donors.', 'One purpose.'],
    accentSecondLine: true,
    description:
      'Every voluntary donation can help hospitals care for patients who need blood.',
  },
  {
    id: 'recipient-connection',
    number: '05',
    range: [290, 359],
    label: 'Recipient Connection',
    headingLines: ['From donor', 'to recipient.'],
    accentSecondLine: true,
    description:
      'BloodFlow helps coordinate the journey between donors, hospital teams and people requesting blood.',
  },
  {
    id: 'impact',
    number: '06',
    range: [360, 469],
    label: 'Impact',
    headingLines: ['Every drop makes', 'a difference.'],
    accentSecondLine: true,
    description:
      'Be part of a community that comes together when someone needs help.',
    showImpactCta: true,
  },
]

export function getStageIndexForSample(sample) {
  for (let i = 0; i < STORY_STAGES.length; i += 1) {
    const [start, end] = STORY_STAGES[i].range
    if (sample >= start && sample <= end) return i
  }
  return sample < 0 ? 0 : STORY_STAGES.length - 1
}

export default function StoryContent({
  activeIndex,
  onJumpToStage,
  onSkipStory,
  staticMode = false,
}) {
  const stage = STORY_STAGES[activeIndex] ?? STORY_STAGES[0]

  const renderHeading = (item, useH1) => {
    const Tag = useH1 ? 'h1' : 'h2'
    return (
      <Tag
        id={useH1 ? 'hero-heading' : undefined}
        className="mt-4 text-[38px] font-bold leading-[1.1] tracking-[-0.02em] text-ink sm:text-[50px] lg:text-[60px]"
      >
        {item.headingLines.map((line, idx) => (
          <span
            key={line}
            className={`block ${
              item.accentSecondLine && idx === 1 ? 'text-brand' : ''
            }`}
          >
            {line}
          </span>
        ))}
      </Tag>
    )
  }

  // Reduced-motion / Save-Data: clean normal document flow
  if (staticMode) {
    return (
      <div className="bf-story-copy">
        <p className="text-[12px] font-bold tracking-[0.26em] text-brand uppercase sm:text-[13px]">
          {STORY_STAGES[0].eyebrow}
        </p>
        {renderHeading(STORY_STAGES[0], true)}
        <p className="mt-5 max-w-[520px] text-[17px] leading-[1.55] text-muted sm:text-[20px]">
          {STORY_STAGES[0].description}
        </p>

        <div className="mt-8 flex w-full flex-col gap-3.5 sm:w-auto sm:flex-row">
          <Link
            to="/donors"
            className="flex h-[56px] w-full items-center justify-center rounded-[10px] bg-brand px-8 text-[15px] font-semibold text-white transition-colors hover:bg-brand-hover active:bg-brand-active sm:w-[200px]"
          >
            I need blood
          </Link>
          <Link
            to="/requests"
            className="flex h-[56px] w-full items-center justify-center rounded-[10px] border border-border bg-white px-8 text-[15px] font-semibold text-ink transition-colors hover:border-ink/30 hover:bg-surface active:bg-border/40 sm:w-[210px]"
          >
            I want to donate
          </Link>
        </div>

        <p className="mt-6 flex flex-wrap items-center gap-x-3 gap-y-1 text-[14px] font-medium text-verified sm:text-[15px]">
          <span>Hospital verification</span>
          <span aria-hidden="true">•</span>
          <span>Contact shared only with consent</span>
        </p>

        <div className="mt-8 space-y-3 border-t border-border pt-6">
          {STORY_STAGES.slice(1).map((item) => (
            <div key={item.id} className="text-[14px] text-muted">
              <span className="font-bold text-brand">{item.number}</span>{' '}
              <span className="font-semibold text-ink">
                {item.headingLines.join(' ')}
              </span>{' '}
              — {item.description}
            </div>
          ))}
        </div>
      </div>
    )
  }

  return (
    <div className="bf-story-copy">
      {/* Stage content area with fixed minimum height so layout stays stable */}
      <div className="relative min-h-[290px] sm:min-h-[340px] lg:min-h-[390px]">
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={stage.id}
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -14 }}
            transition={{ duration: 0.3, ease: EASE }}
            className="flex flex-col items-start"
          >
            <p className="text-[12px] font-bold tracking-[0.24em] text-brand uppercase sm:text-[13px]">
              {stage.eyebrow || `STEP ${stage.number}  •  ${stage.label}`}
            </p>

            {/* Keep a single meaningful homepage H1 (Stage 01) */}
            {renderHeading(stage, stage.id === 'blood-flow')}

            <p className="mt-5 max-w-[510px] text-[17px] leading-[1.55] text-muted sm:text-[20px]">
              {stage.description}
            </p>

            {stage.showHeroActions && (
              <>
                <div className="mt-8 flex w-full flex-col gap-3.5 sm:w-auto sm:flex-row">
                  <Link
                    to="/donors"
                    className="flex h-[56px] w-full items-center justify-center rounded-[10px] bg-brand px-8 text-[15px] font-semibold text-white transition-colors hover:bg-brand-hover active:bg-brand-active sm:w-[200px]"
                  >
                    I need blood
                  </Link>
                  <Link
                    to="/requests"
                    className="flex h-[56px] w-full items-center justify-center rounded-[10px] border border-border bg-white px-8 text-[15px] font-semibold text-ink transition-colors hover:border-ink/30 hover:bg-surface active:bg-border/40 sm:w-[210px]"
                  >
                    I want to donate
                  </Link>
                </div>

                <p className="mt-6 flex flex-wrap items-center gap-x-3 gap-y-1 text-[14px] font-medium text-verified sm:text-[15px]">
                  <span>Hospital verification</span>
                  <span aria-hidden="true">•</span>
                  <span>Contact shared only with consent</span>
                </p>
              </>
            )}

            {stage.showImpactCta && (
              <div className="mt-8">
                <Link
                  to="/requests"
                  className="inline-flex h-[56px] items-center justify-center rounded-[10px] bg-brand px-9 text-[15px] font-semibold text-white transition-colors hover:bg-brand-hover active:bg-brand-active"
                >
                  I want to donate
                </Link>
              </div>
            )}
          </motion.div>
        </AnimatePresence>
      </div>

      {/* Subtle stage progress + Skip story link */}
      <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-border/80 pt-5">
        <div
          className="flex items-center gap-2"
          role="group"
          aria-label="Story stages"
        >
          {STORY_STAGES.map((item, idx) => {
            const active = idx === activeIndex
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onJumpToStage?.(idx)}
                aria-label={`Jump to stage ${item.number}: ${item.label}`}
                aria-current={active ? 'step' : undefined}
                className={`h-2 cursor-pointer rounded-full transition-all duration-300 ${
                  active
                    ? 'w-8 bg-brand'
                    : 'w-2 bg-border hover:bg-muted/60'
                }`}
              />
            )
          })}
          <span className="ml-2 text-[12px] font-semibold text-muted">
            {stage.number} / 06
          </span>
        </div>

        <button
          type="button"
          onClick={onSkipStory}
          className="cursor-pointer text-[13px] font-semibold text-muted transition-colors hover:text-brand focus:outline-none focus-visible:ring-2 focus-visible:ring-brand rounded-sm"
        >
          Skip story ↓
        </button>
      </div>
    </div>
  )
}
