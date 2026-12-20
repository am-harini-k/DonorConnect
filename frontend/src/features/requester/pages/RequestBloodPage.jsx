import { useState } from 'react'
import { Link } from 'react-router-dom'
import RequestMapCard from '../../../components/common/RequestMapCard'
import { BLOOD_GROUPS, NEARBY_REQUESTS } from '../../../data/mockData'

const WIZARD_STEPS = [
  { id: 'details', code: 'R01', label: 'Request blood' },
  { id: 'hospital', code: 'R02', label: 'Choose hospital' },
  { id: 'location', code: 'R03', label: 'Confirm location' },
  { id: 'document', code: 'R04', label: 'Hospital document' },
  { id: 'review', code: 'R05', label: 'Review request' },
  { id: 'tracking', code: 'R06–R15', label: 'Live tracking' },
]

const TRACKING_STAGES = [
  { code: 'R06', title: 'Request submitted', detail: 'Received with demo hospital slip attached.' },
  { code: 'R07', title: 'Hospital review', detail: 'Staff checking document validity (R08 if update needed).' },
  { code: 'R09', title: 'Finding volunteers', detail: 'Matching eligible donors within 5 km (R10 expands radius).' },
  { code: 'R11', title: '1 of 3 units confirmed', detail: 'Hospital confirmed the first donated unit.' },
  { code: 'R12', title: 'Awaiting confirmation', detail: 'Two volunteers are currently on the way.' },
  { code: 'R13', title: 'Request fulfilled', detail: 'All requested units recorded. Hospital follow-up (R15) ready.' },
]

export default function RequestBloodPage({ onActionNotice }) {
  const [stepIdx, setStepIdx] = useState(0)
  const [bloodGroup, setBloodGroup] = useState('A+')
  const [units, setUnits] = useState(3)
  const [urgency, setUrgency] = useState('Urgent')
  const [hospitalId, setHospitalId] = useState(NEARBY_REQUESTS[0].id)
  const [docName, setDocName] = useState('bayview-slip-demo.pdf')
  const [trackIdx, setTrackIdx] = useState(0)
  const [cancelled, setCancelled] = useState(false)

  const selectedHospital =
    NEARBY_REQUESTS.find((h) => h.id === hospitalId) ?? NEARBY_REQUESTS[0]
  const currentStep = WIZARD_STEPS[stepIdx]

  return (
    <>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-[13px] font-bold tracking-[0.06em] text-brand uppercase">
            Requester Flow • {currentStep.code}
          </p>
          <h1 className="mt-1 text-[28px] font-bold text-ink sm:text-[34px]">
            {currentStep.label}
          </h1>
        </div>
        <Link
          to="/dashboard/requests"
          className="inline-flex h-[42px] items-center justify-center rounded-[10px] border border-border bg-white px-5 text-[14px] font-semibold text-ink hover:bg-surface"
        >
          Back to my requests
        </Link>
      </div>

      {/* Stepper bar */}
      <div className="mt-6 flex flex-wrap gap-2">
        {WIZARD_STEPS.map((s, idx) => (
          <button
            key={s.id}
            type="button"
            onClick={() => {
              setStepIdx(idx)
              setCancelled(false)
            }}
            className={`h-[36px] cursor-pointer rounded-[10px] px-3.5 text-[13px] font-semibold transition-colors ${
              idx === stepIdx
                ? 'bg-brand text-white'
                : idx < stepIdx
                  ? 'bg-verified-bg text-verified'
                  : 'bg-surface text-muted hover:text-ink'
            }`}
          >
            {s.code} {s.label}
          </button>
        ))}
      </div>

      <div className="mt-7 max-w-[760px] rounded-[18px] bg-surface p-6">
        {stepIdx === 0 && (
          <div className="space-y-5">
            <div>
              <p className="text-[14px] font-semibold text-muted">Blood group</p>
              <div className="mt-2.5 grid grid-cols-4 gap-2.5">
                {BLOOD_GROUPS.map((g) => (
                  <button
                    key={g}
                    type="button"
                    onClick={() => setBloodGroup(g)}
                    className={`h-[46px] cursor-pointer rounded-[10px] text-[15px] font-semibold ${
                      bloodGroup === g
                        ? 'bg-brand text-white'
                        : 'border border-border bg-white text-ink hover:bg-surface'
                    }`}
                  >
                    {g}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-[14px] font-semibold text-muted">
                  Units needed
                </label>
                <input
                  type="number"
                  min={1}
                  max={10}
                  value={units}
                  onChange={(e) => setUnits(Number(e.target.value) || 1)}
                  className="mt-2 h-[48px] w-full rounded-[9px] border border-border bg-white px-4 text-[16px] text-ink"
                />
              </div>
              <div>
                <label className="block text-[14px] font-semibold text-muted">
                  Urgency
                </label>
                <select
                  value={urgency}
                  onChange={(e) => setUrgency(e.target.value)}
                  className="mt-2 h-[48px] w-full rounded-[9px] border border-border bg-white px-4 text-[16px] text-ink"
                >
                  <option>Urgent</option>
                  <option>Standard</option>
                </select>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setStepIdx(1)}
              className="flex h-[50px] w-full cursor-pointer items-center justify-center rounded-[10px] bg-brand text-[15px] font-semibold text-white hover:bg-brand-hover sm:w-[220px]"
            >
              Continue to hospital
            </button>
          </div>
        )}

        {stepIdx === 1 && (
          <div className="space-y-4">
            {NEARBY_REQUESTS.map((h) => (
              <button
                key={h.id}
                type="button"
                onClick={() => setHospitalId(h.id)}
                className={`flex w-full cursor-pointer items-center justify-between rounded-[12px] border p-4 text-left transition-colors ${
                  hospitalId === h.id
                    ? 'border-brand bg-white ring-1 ring-brand/20'
                    : 'border-border bg-white hover:bg-soft-crimson/20'
                }`}
              >
                <div>
                  <p className="text-[16px] font-bold text-ink">{h.hospital}</p>
                  <p className="text-[14px] text-muted">{h.address} • {h.distance}</p>
                </div>
                <span className="text-[14px] font-semibold text-brand">
                  {hospitalId === h.id ? 'Selected' : 'Select'}
                </span>
              </button>
            ))}

            <div className="flex gap-3 pt-2">
              <button
                type="button"
                onClick={() => setStepIdx(0)}
                className="h-[48px] flex-1 cursor-pointer rounded-[10px] border border-border bg-white text-[15px] font-semibold text-ink"
              >
                Back
              </button>
              <button
                type="button"
                onClick={() => setStepIdx(2)}
                className="h-[48px] flex-1 cursor-pointer rounded-[10px] bg-brand text-[15px] font-semibold text-white hover:bg-brand-hover"
              >
                Confirm location
              </button>
            </div>
          </div>
        )}

        {stepIdx === 2 && (
          <div className="space-y-5">
            <RequestMapCard
              activeRequestId={hospitalId}
              heightClass="h-[300px]"
              onPinClick={(pin) => setHospitalId(pin.requestId)}
            />
            <p className="text-[15px] font-semibold text-ink">
              {selectedHospital.hospital} — {selectedHospital.address}
            </p>
            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => setStepIdx(1)}
                className="h-[48px] flex-1 cursor-pointer rounded-[10px] border border-border bg-white text-[15px] font-semibold text-ink"
              >
                Back
              </button>
              <button
                type="button"
                onClick={() => setStepIdx(3)}
                className="h-[48px] flex-1 cursor-pointer rounded-[10px] bg-brand text-[15px] font-semibold text-white hover:bg-brand-hover"
              >
                Continue to document
              </button>
            </div>
          </div>
        )}

        {stepIdx === 3 && (
          <div className="space-y-5">
            <div className="rounded-[12px] border border-dashed border-border bg-white p-6 text-center">
              <p className="text-[16px] font-bold text-ink">
                Hospital requisition slip (demo)
              </p>
              <p className="mt-1 text-[14px] text-muted">
                Selected file: <span className="font-semibold text-ink">{docName}</span>
              </p>
              <input
                type="file"
                accept=".pdf,.png,.jpg,.jpeg"
                onChange={(e) => {
                  const file = e.target.files?.[0]
                  if (file) setDocName(file.name)
                }}
                className="mt-4 text-[14px]"
              />
            </div>
            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => setStepIdx(2)}
                className="h-[48px] flex-1 cursor-pointer rounded-[10px] border border-border bg-white text-[15px] font-semibold text-ink"
              >
                Back
              </button>
              <button
                type="button"
                onClick={() => setStepIdx(4)}
                className="h-[48px] flex-1 cursor-pointer rounded-[10px] bg-brand text-[15px] font-semibold text-white hover:bg-brand-hover"
              >
                Review request
              </button>
            </div>
          </div>
        )}

        {stepIdx === 4 && (
          <div className="space-y-5">
            <dl className="space-y-3 rounded-[12px] bg-white p-5 text-[15px]">
              <div className="flex justify-between gap-4">
                <dt className="text-muted">Blood group</dt>
                <dd className="font-bold text-brand">{bloodGroup}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-muted">Units requested</dt>
                <dd className="font-semibold text-ink">{units}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-muted">Urgency</dt>
                <dd className="font-semibold text-ink">{urgency}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-muted">Hospital</dt>
                <dd className="font-semibold text-ink">{selectedHospital.hospital}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-muted">Document</dt>
                <dd className="font-semibold text-ink">{docName}</dd>
              </div>
            </dl>
            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => setStepIdx(3)}
                className="h-[48px] flex-1 cursor-pointer rounded-[10px] border border-border bg-white text-[15px] font-semibold text-ink"
              >
                Back
              </button>
              <button
                type="button"
                onClick={() => {
                  setStepIdx(5)
                  setTrackIdx(0)
                  onActionNotice?.('Demo blood request submitted for hospital verification.')
                }}
                className="h-[48px] flex-1 cursor-pointer rounded-[10px] bg-brand text-[15px] font-semibold text-white hover:bg-brand-hover"
              >
                Submit request
              </button>
            </div>
          </div>
        )}

        {stepIdx === 5 && (
          <div className="space-y-5">
            {cancelled ? (
              <div className="rounded-[12px] border border-brand/25 bg-soft-crimson p-5">
                <p className="text-[18px] font-bold text-brand">
                  R14 — Request cancelled
                </p>
                <p className="mt-1 text-[14px] text-ink">
                  Outreach has been stopped (demo state). You can start a new request anytime.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setCancelled(false)
                    setStepIdx(0)
                  }}
                  className="mt-4 h-[44px] cursor-pointer rounded-[10px] bg-brand px-5 text-[14px] font-semibold text-white"
                >
                  Start new request
                </button>
              </div>
            ) : (
              <>
                <div className="space-y-2.5">
                  {TRACKING_STAGES.map((st, idx) => (
                    <div
                      key={st.code}
                      className={`rounded-[12px] border p-4 ${
                        idx === trackIdx
                          ? 'border-brand bg-white'
                          : idx < trackIdx
                            ? 'border-verified/20 bg-verified-bg/60'
                            : 'border-border bg-white opacity-70'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-4">
                        <p className="text-[15px] font-bold text-ink">
                          {st.code} — {st.title}
                        </p>
                        {idx <= trackIdx && (
                          <span className="text-[12px] font-semibold text-verified">
                            {idx === trackIdx ? 'Current' : 'Done'}
                          </span>
                        )}
                      </div>
                      <p className="mt-1 text-[14px] text-muted">{st.detail}</p>
                    </div>
                  ))}
                </div>

                <div className="flex flex-wrap gap-3">
                  <button
                    type="button"
                    onClick={() =>
                      setTrackIdx((prev) =>
                        Math.min(prev + 1, TRACKING_STAGES.length - 1)
                      )
                    }
                    className="h-[46px] cursor-pointer rounded-[10px] bg-brand px-6 text-[14px] font-semibold text-white hover:bg-brand-hover"
                  >
                    Advance demo status
                  </button>
                  <button
                    type="button"
                    onClick={() => setCancelled(true)}
                    className="h-[46px] cursor-pointer rounded-[10px] border border-brand/30 bg-soft-crimson px-6 text-[14px] font-semibold text-brand"
                  >
                    Cancel request (R14)
                  </button>
                </div>
              </>
            )}
          </div>
        )}
      </div>
    </>
  )
}
