import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import PublicPageShell from '../../../components/layout/PublicPageShell'
import RequestMapCard from '../../../components/common/RequestMapCard'
import { BLOOD_GROUPS, LOCATION_OPTIONS } from '../../../data/mockData'

export default function FindDonorsPage({ onActionNotice }) {
  const [searchParams, setSearchParams] = useSearchParams()
  const navigate = useNavigate()
  const initialGroup = BLOOD_GROUPS.includes(searchParams.get('group'))
    ? searchParams.get('group')
    : 'A+'

  const [selectedGroup, setSelectedGroup] = useState(initialGroup)
  const [locationIdx, setLocationIdx] = useState(0)

  const currentLocation = LOCATION_OPTIONS[locationIdx]
  const matchCount = currentLocation.donorMatches[selectedGroup] ?? 0

  const handleGroupChange = (group) => {
    setSelectedGroup(group)
    setSearchParams({ group })
  }

  return (
    <PublicPageShell
      title="Find donors"
      subtitle="Search by blood group and area. Exact donor locations stay private."
    >
      <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12 lg:gap-10">
        {/* Left filter panel matching Figma P02 */}
        <div className="flex flex-col justify-between rounded-[18px] bg-surface p-6 sm:p-[26px] lg:col-span-5 lg:min-h-[490px]">
          <div>
            <p className="text-[16px] font-semibold text-ink">Blood group</p>
            <div
              className="mt-4 grid grid-cols-4 gap-3"
              role="group"
              aria-label="Select blood group"
            >
              {BLOOD_GROUPS.map((group) => {
                const isSelected = selectedGroup === group
                return (
                  <button
                    key={group}
                    type="button"
                    onClick={() => handleGroupChange(group)}
                    aria-pressed={isSelected}
                    className={`flex h-[49px] cursor-pointer items-center justify-center rounded-[10px] text-[15px] font-semibold transition-colors ${
                      isSelected
                        ? 'bg-brand text-white hover:bg-brand-hover active:bg-brand-active'
                        : 'border border-border bg-white text-ink hover:border-ink/30 hover:bg-surface'
                    }`}
                  >
                    {group}
                  </button>
                )
              })}
            </div>

            <label
              htmlFor="find-donors-area"
              className="mt-7 block text-[14px] font-semibold text-muted"
            >
              Search area
            </label>
            <div className="relative mt-2.5">
              <select
                id="find-donors-area"
                value={locationIdx}
                onChange={(e) => setLocationIdx(Number(e.target.value))}
                className="h-[52px] w-full cursor-pointer appearance-none rounded-[9px] border border-border bg-white px-4 pr-10 text-[16px] font-medium text-ink focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/15"
              >
                {LOCATION_OPTIONS.map((opt, idx) => (
                  <option key={opt.radius} value={idx}>
                    {`${opt.label}   •   ${opt.radius}`}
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

            <p className="mt-8 text-[17px] font-semibold text-verified">
              {matchCount} available {selectedGroup} donors within{' '}
              {currentLocation.radius}
            </p>
          </div>

          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <button
              type="button"
              onClick={() =>
                onActionNotice?.(
                  `Demo mode: showing ${matchCount} matching ${selectedGroup} donors within ${currentLocation.radius}. Contact sharing requires sign-in.`
                )
              }
              className="flex h-[54px] flex-1 cursor-pointer items-center justify-center rounded-[10px] bg-brand text-[15px] font-semibold text-white transition-colors hover:bg-brand-hover active:bg-brand-active"
            >
              View {matchCount} donors
            </button>
            <Link
              to="/map"
              className="flex h-[54px] flex-1 items-center justify-center rounded-[10px] border border-border bg-white text-[15px] font-semibold text-ink transition-colors hover:bg-surface"
            >
              View map
            </Link>
          </div>
        </div>

        {/* Right map */}
        <div className="lg:col-span-7">
          <RequestMapCard
            activeBloodGroup={selectedGroup}
            radiusLabel={`Within ${currentLocation.radius}`}
            onPinClick={(pin) => navigate(`/requests/${pin.requestId}`)}
          />
        </div>
      </div>
    </PublicPageShell>
  )
}
