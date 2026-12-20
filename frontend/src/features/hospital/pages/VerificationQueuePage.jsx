import { useState } from 'react'
import { NEARBY_REQUESTS } from '../../../data/mockData'

export default function VerificationQueuePage({ onActionNotice }) {
  const [selectedId, setSelectedId] = useState(NEARBY_REQUESTS[0].id)
  const [radius, setRadius] = useState('5 km')
  const [verifiedMap, setVerifiedMap] = useState({})
  const selected =
    NEARBY_REQUESTS.find((r) => r.id === selectedId) ?? NEARBY_REQUESTS[0]

  return (
    <>
      <p className="text-[13px] font-bold tracking-[0.06em] text-brand uppercase">
        Staff Workflow • S02–S06 / S16
      </p>
      <h1 className="mt-1 text-[30px] font-bold text-ink sm:text-[34px]">
        Verification queue
      </h1>
      <p className="mt-2 text-[16px] text-muted">
        Inspect requisition slips (S04), check duplicates (S05), and configure search radius (S06).
      </p>

      <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
        <div className="space-y-3 lg:col-span-5">
          {NEARBY_REQUESTS.map((req) => (
            <button
              key={req.id}
              type="button"
              onClick={() => setSelectedId(req.id)}
              className={`w-full cursor-pointer rounded-[14px] border p-4 text-left transition-colors ${
                selectedId === req.id
                  ? 'border-brand bg-soft-crimson/30'
                  : 'border-border bg-white hover:bg-surface'
              }`}
            >
              <div className="flex items-center justify-between">
                <p className="text-[16px] font-bold text-ink">
                  {req.code} — {req.bloodGroup}
                </p>
                <span className="text-[12px] font-semibold text-verified">
                  {verifiedMap[req.id] ? 'Approved' : 'Pending review'}
                </span>
              </div>
              <p className="mt-1 text-[14px] text-muted">
                {req.hospital} • {req.units}
              </p>
            </button>
          ))}
        </div>

        <div className="rounded-[18px] bg-surface p-6 lg:col-span-7">
          <h2 className="text-[20px] font-bold text-ink">
            Verify {selected.code} (S03)
          </h2>
          <p className="mt-1 text-[14px] text-muted">
            Duplicate check (S05): No matching open request found.
          </p>

          <div className="mt-5 rounded-[12px] border border-border bg-white p-5">
            <p className="text-[14px] font-semibold text-ink">
              Document preview (S04): {selected.code.toLowerCase()}-slip.pdf
            </p>
            <p className="mt-1 text-[13px] text-muted">
              Signed hospital requisition • {selected.department}
            </p>
          </div>

          <div className="mt-5">
            <label className="block text-[14px] font-semibold text-muted">
              Configure search radius (S06)
            </label>
            <select
              value={radius}
              onChange={(e) => setRadius(e.target.value)}
              className="mt-2 h-[48px] w-full rounded-[9px] border border-border bg-white px-4 text-[15px]"
            >
              <option>5 km</option>
              <option>10 km</option>
              <option>15 km</option>
            </select>
          </div>

          <div className="mt-6 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => {
                setVerifiedMap((prev) => ({ ...prev, [selected.id]: true }))
                onActionNotice?.(
                  `Demo: ${selected.code} verified with ${radius} outreach radius.`
                )
              }}
              className="h-[48px] cursor-pointer rounded-[10px] bg-brand px-6 text-[15px] font-semibold text-white hover:bg-brand-hover"
            >
              Approve & verify
            </button>
            <button
              type="button"
              onClick={() =>
                onActionNotice?.(
                  `Demo: Correction requested for ${selected.code} (S16).`
                )
              }
              className="h-[48px] cursor-pointer rounded-[10px] border border-border bg-white px-6 text-[15px] font-semibold text-ink hover:bg-surface"
            >
              Request correction (S16)
            </button>
          </div>
        </div>
      </div>
    </>
  )
}
