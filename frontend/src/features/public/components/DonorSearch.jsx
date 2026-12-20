import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import RequestMapCard from '../../../components/common/RequestMapCard'
import { BLOOD_GROUPS, LOCATION_OPTIONS } from '../../../data/mockData'

export default function DonorSearch({
  selectedBloodGroup,
  onSelectBloodGroup,
}) {
  const navigate = useNavigate()
  const [locationIdx, setLocationIdx] = useState(0)
  const currentLocation = LOCATION_OPTIONS[locationIdx]

  return (
    <section
      id="find-donor"
      className="scroll-mt-20 bg-white py-16 sm:py-20 lg:py-[90px]"
      aria-labelledby="find-donor-heading"
    >
      <div className="mx-auto grid max-w-[1440px] grid-cols-1 items-center gap-12 px-5 sm:px-8 lg:grid-cols-12 lg:gap-12 lg:px-20">
        {/* Left column: Search controls */}
        <div className="lg:col-span-5">
          <h2
            id="find-donor-heading"
            className="text-[32px] font-bold leading-tight text-ink sm:text-[40px]"
          >
            Find a donor
          </h2>

          <p className="mt-7 text-[16px] font-semibold text-ink">Blood group</p>

          <div
            className="mt-3.5 grid grid-cols-4 gap-3 sm:gap-[15px]"
            role="group"
            aria-label="Select blood group"
          >
            {BLOOD_GROUPS.map((group) => {
              const isSelected = selectedBloodGroup === group
              return (
                <button
                  key={group}
                  type="button"
                  onClick={() => onSelectBloodGroup(group)}
                  aria-pressed={isSelected}
                  className={`flex h-[48px] cursor-pointer items-center justify-center rounded-[10px] text-[15px] font-semibold transition-colors ${
                    isSelected
                      ? 'bg-brand text-white hover:bg-brand-hover active:bg-brand-active'
                      : 'border border-border bg-white text-ink hover:border-ink/30 hover:bg-surface active:bg-border/40'
                  }`}
                >
                  {group}
                </button>
              )
            })}
          </div>

          <label
            htmlFor="location-radius"
            className="mt-8 block text-[14px] font-semibold text-muted"
          >
            Location
          </label>
          <div className="relative mt-2.5">
            <select
              id="location-radius"
              value={locationIdx}
              onChange={(e) => setLocationIdx(Number(e.target.value))}
              className="h-[52px] w-full cursor-pointer appearance-none rounded-[9px] border border-border bg-white px-4 pr-10 text-[16px] font-medium text-ink transition-colors hover:border-ink/30 focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/15"
            >
              {LOCATION_OPTIONS.map((opt, idx) => (
                <option key={opt.radius} value={idx}>
                  {`${opt.shortLabel}   •   ${opt.radius}`}
                </option>
              ))}
            </select>
            <span
              className="pointer-events-none absolute top-1/2 right-4 -translate-y-1/2 text-[22px] leading-none text-muted"
              aria-hidden="true"
            >
              ›
            </span>
          </div>

          <Link
            to={`/donors?group=${encodeURIComponent(selectedBloodGroup)}`}
            className="mt-8 flex h-[54px] w-full items-center justify-center gap-3 rounded-[10px] bg-brand text-[15px] font-semibold text-white transition-colors hover:bg-brand-hover active:bg-brand-active"
          >
            <span>Search donors</span>
            <span aria-hidden="true">→</span>
          </Link>
        </div>

        {/* Right column: Map with interactive blood-group pins */}
        <div className="lg:col-span-7">
          <RequestMapCard
            activeBloodGroup={selectedBloodGroup}
            radiusLabel={`Within ${currentLocation.radius}`}
            heightClass="h-[300px] sm:h-[380px] lg:h-[445px]"
            onPinClick={(pin) => navigate(`/requests/${pin.requestId}`)}
          />
        </div>
      </div>
    </section>
  )
}
