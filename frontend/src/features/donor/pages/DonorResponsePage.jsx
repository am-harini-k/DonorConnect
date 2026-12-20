import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import RequestMapCard from '../../../components/common/RequestMapCard'
import { NEARBY_REQUESTS } from '../../../data/mockData'

const DONOR_STEPS = [
  { code: 'D01–D02', title: 'Can you help?', detail: 'You received a verified invitation near your area.' },
  { code: 'D03', title: 'Confirm availability', detail: 'Consent before sharing your phone number with the hospital.' },
  { code: 'D05', title: 'Your place is confirmed', detail: 'Standby queue (D06) and promotions (D07) update automatically.' },
  { code: 'D08', title: 'Hospital directions', detail: 'Check the gate and route before heading in.' },
  { code: 'D09', title: 'Arrival recorded', detail: 'Hospital desk marks your check-in.' },
  { code: 'D11', title: 'Hospital screening', detail: 'Medical staff complete standard eligibility checks.' },
  { code: 'D12–D14', title: 'Donation confirmed', detail: 'Thank you! Your confirmed donation record is saved.' },
]

export default function DonorResponsePage({ onActionNotice }) {
  const { requestId } = useParams()
  const request =
    NEARBY_REQUESTS.find((r) => r.id === requestId) ?? NEARBY_REQUESTS[0]
  const [stepIdx, setStepIdx] = useState(0)
  const [declined, setDeclined] = useState(false)
  const [consent, setConsent] = useState(false)

  const current = DONOR_STEPS[stepIdx]

  return (
    <>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-[13px] font-bold tracking-[0.06em] text-brand uppercase">
            Donor Response • {current.code}
          </p>
          <h1 className="mt-1 text-[28px] font-bold text-ink sm:text-[34px]">
            {declined ? 'Invitation declined (D04)' : current.title}
          </h1>
          <p className="mt-1 text-[15px] text-muted">
            {request.hospital} • {request.bloodGroup} • {request.shortDistance}
          </p>
        </div>
        <Link
          to="/dashboard/donations"
          className="inline-flex h-[42px] items-center justify-center rounded-[10px] border border-border bg-white px-5 text-[14px] font-semibold text-ink hover:bg-surface"
        >
          My donations
        </Link>
      </div>

      {/* Step progress */}
      {!declined && (
        <div className="mt-6 flex flex-wrap gap-2">
          {DONOR_STEPS.map((s, idx) => (
            <button
              key={s.code}
              type="button"
              onClick={() => setStepIdx(idx)}
              className={`h-[34px] cursor-pointer rounded-[10px] px-3 text-[12px] font-semibold ${
                idx === stepIdx
                  ? 'bg-brand text-white'
                  : idx < stepIdx
                    ? 'bg-verified-bg text-verified'
                    : 'bg-surface text-muted'
              }`}
            >
              {s.code}
            </button>
          ))}
        </div>
      )}

      <div className="mt-7 grid grid-cols-1 gap-8 lg:grid-cols-12">
        <div className="rounded-[18px] bg-surface p-6 lg:col-span-6">
          {declined ? (
            <div className="space-y-4">
              <p className="text-[16px] text-ink">
                No problem. We&apos;ll notify the next available volunteer on the standby list.
              </p>
              <button
                type="button"
                onClick={() => {
                  setDeclined(false)
                  setStepIdx(0)
                }}
                className="h-[48px] cursor-pointer rounded-[10px] bg-brand px-6 text-[15px] font-semibold text-white"
              >
                Re-open invitation
              </button>
            </div>
          ) : (
            <div className="space-y-5">
              <p className="text-[16px] leading-[25px] text-muted">
                {current.detail}
              </p>

              {stepIdx === 1 && (
                <label className="flex cursor-pointer items-start gap-3 rounded-[12px] border border-border bg-white p-4">
                  <input
                    type="checkbox"
                    checked={consent}
                    onChange={(e) => setConsent(e.target.checked)}
                    className="mt-1 h-5 w-5 accent-brand"
                  />
                  <span className="text-[14px] text-ink">
                    I consent to share my contact number with {request.hospital} for {request.code}.
                  </span>
                </label>
              )}

              {stepIdx === 6 && (
                <div className="rounded-[12px] border border-verified/20 bg-verified-bg p-5 text-[14px] text-verified">
                  <p className="text-[17px] font-bold">Thank you, Alex! (D13)</p>
                  <p className="mt-1">
                    Demo donation record (D14) saved for {request.hospital} ({request.bloodGroup}).
                  </p>
                </div>
              )}

              <div className="flex flex-wrap gap-3">
                {stepIdx < DONOR_STEPS.length - 1 ? (
                  <button
                    type="button"
                    onClick={() => {
                      if (stepIdx === 1 && !consent) {
                        onActionNotice?.('Please check the consent box to continue.')
                        return
                      }
                      setStepIdx((prev) => prev + 1)
                    }}
                    className="h-[48px] cursor-pointer rounded-[10px] bg-brand px-6 text-[15px] font-semibold text-white hover:bg-brand-hover"
                  >
                    {stepIdx === 0 ? 'Yes, I can help' : 'Continue'}
                  </button>
                ) : (
                  <Link
                    to="/dashboard"
                    className="inline-flex h-[48px] items-center justify-center rounded-[10px] bg-brand px-6 text-[15px] font-semibold text-white hover:bg-brand-hover"
                  >
                    Back to dashboard
                  </Link>
                )}

                {stepIdx === 0 && (
                  <button
                    type="button"
                    onClick={() => setDeclined(true)}
                    className="h-[48px] cursor-pointer rounded-[10px] border border-border bg-white px-6 text-[15px] font-semibold text-ink hover:bg-surface"
                  >
                    Decline (D04)
                  </button>
                )}

                {stepIdx > 0 && stepIdx < 4 && (
                  <button
                    type="button"
                    onClick={() => {
                      setStepIdx(0)
                      onActionNotice?.('Commitment released (D10). Standby donor promoted.')
                    }}
                    className="h-[48px] cursor-pointer rounded-[10px] border border-brand/30 bg-soft-crimson px-5 text-[14px] font-semibold text-brand"
                  >
                    Release commitment (D10)
                  </button>
                )}
              </div>
            </div>
          )}
        </div>

        <div className="lg:col-span-6">
          <RequestMapCard
            activeRequestId={request.id}
            heightClass="h-[340px]"
          />
        </div>
      </div>
    </>
  )
}
