import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import RequestMapCard from '../../../components/common/RequestMapCard'
import { AVAILABLE_DONORS } from '../data/memberMockData'
import { BLOOD_GROUPS } from '../../../data/mockData'

export default function ExplorePage({ onActionNotice }) {
  const navigate = useNavigate()
  const [selectedGroup, setSelectedGroup] = useState('All')

  const filteredDonors =
    selectedGroup === 'All'
      ? AVAILABLE_DONORS
      : AVAILABLE_DONORS.filter((d) => d.bloodGroup === selectedGroup)

  return (
    <>
      <h1 className="text-[30px] font-bold text-ink sm:text-[34px]">
        Explore nearby
      </h1>
      <p className="mt-2 text-[16px] text-muted">
        View available volunteers and verified requests within 5 km. Exact donor locations stay private.
      </p>

      {/* Blood group filter chips */}
      <div className="mt-6 flex flex-wrap gap-2">
        {['All', ...BLOOD_GROUPS].map((group) => (
          <button
            key={group}
            type="button"
            onClick={() => setSelectedGroup(group)}
            className={`h-[38px] cursor-pointer rounded-[10px] px-4 text-[14px] font-semibold transition-colors ${
              selectedGroup === group
                ? 'bg-brand text-white'
                : 'border border-border bg-white text-ink hover:bg-surface'
            }`}
          >
            {group}
          </button>
        ))}
      </div>

      <div className="mt-7 grid grid-cols-1 gap-8 xl:grid-cols-12">
        {/* Donor cards */}
        <div className="space-y-3 xl:col-span-6">
          <h2 className="text-[18px] font-bold text-ink">
            Available donors ({filteredDonors.length})
          </h2>
          {filteredDonors.length === 0 ? (
            <div className="rounded-[14px] bg-surface p-6 text-[15px] text-muted">
              No demo donors match {selectedGroup} within 5 km. Try selecting &ldquo;All&rdquo;.
            </div>
          ) : (
            filteredDonors.map((donor) => (
              <div
                key={donor.id}
                className="flex flex-col justify-between gap-4 rounded-[14px] border border-border bg-white p-5 sm:flex-row sm:items-center"
              >
                <div className="flex items-center gap-4">
                  <div className="flex size-[52px] shrink-0 items-center justify-center rounded-[10px] bg-soft-crimson text-[16px] font-bold text-brand">
                    {donor.bloodGroup}
                  </div>
                  <div>
                    <p className="text-[17px] font-bold text-ink">{donor.name}</p>
                    <p className="text-[14px] text-muted">
                      {donor.area} • {donor.distance}
                    </p>
                    <p className="mt-0.5 text-[13px] font-semibold text-verified">
                      {donor.status}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    onActionNotice?.(
                      `Demo contact request sent to ${donor.name}. Phone details remain private until approved.`
                    )
                  }
                  className="h-[44px] shrink-0 cursor-pointer rounded-[10px] bg-brand px-5 text-[14px] font-semibold text-white transition-colors hover:bg-brand-hover"
                >
                  Request contact
                </button>
              </div>
            ))
          )}
        </div>

        {/* Map */}
        <div className="xl:col-span-6">
          <h2 className="mb-3 text-[18px] font-bold text-ink">Donor map</h2>
          <RequestMapCard
            activeBloodGroup={selectedGroup === 'All' ? 'A+' : selectedGroup}
            heightClass="h-[320px] sm:h-[380px]"
            onPinClick={(pin) => navigate(`/requests/${pin.requestId}`)}
          />
        </div>
      </div>
    </>
  )
}
