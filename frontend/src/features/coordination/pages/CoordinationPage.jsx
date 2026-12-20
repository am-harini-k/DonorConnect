import { useState } from 'react'
import RequestMapCard from '../../../components/common/RequestMapCard'

const INITIAL_GROUP = [
  { id: 'D101', name: 'Arun K.', status: 'Confirmed', blood: 'A+' },
  { id: 'D102', name: 'Meera S.', status: 'Arrived (C07)', blood: 'A+' },
  { id: 'D103', name: 'Ravi P.', status: 'Standby (C05)', blood: 'A+' },
]

export default function CoordinationPage({ onActionNotice }) {
  const [radius, setRadius] = useState('5 km')
  const [unitsConfirmed, setUnitsConfirmed] = useState(1)
  const [closed, setClosed] = useState(false)
  const [group, setGroup] = useState(INITIAL_GROUP)

  const confirmUnit = () => {
    setUnitsConfirmed((u) => Math.min(3, u + 1))
    onActionNotice?.('Demo unit confirmed and logged (C15 / C21).')
  }

  const promoteStandby = () => {
    setGroup((prev) =>
      prev.map((m) =>
        m.id === 'D103' ? { ...m, status: 'Promoted (C11)' } : m
      )
    )
    onActionNotice?.('Standby volunteer D103 promoted to active group (C11).')
  }

  return (
    <>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <p className="text-[13px] font-bold tracking-[0.06em] text-brand uppercase">
            Coordination Ops • C01–C22
          </p>
          <h1 className="mt-1 text-[30px] font-bold text-ink sm:text-[34px]">
            {closed ? 'Request closed (C22)' : 'Coordination dashboard'}
          </h1>
          <p className="mt-1 text-[15px] text-muted">
            REQ101 • Bayview Hospital • {unitsConfirmed} of 3 units recorded (C21)
          </p>
        </div>

        <select
          value={radius}
          onChange={(e) => setRadius(e.target.value)}
          className="h-[44px] rounded-[10px] border border-border bg-white px-4 text-[14px] font-semibold text-ink"
        >
          <option>5 km</option>
          <option>10 km</option>
          <option>15 km</option>
        </select>
      </div>

      <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
        <div className="space-y-4 rounded-[18px] bg-surface p-6 lg:col-span-6">
          <h2 className="text-[18px] font-bold text-ink">
            Active donor group & waiting list (C04–C05)
          </h2>
          {group.map((m) => (
            <div
              key={m.id}
              className="flex items-center justify-between rounded-[12px] border border-border bg-white p-4"
            >
              <div>
                <p className="text-[15px] font-bold text-ink">
                  {m.id} — {m.name} ({m.blood})
                </p>
                <p className="text-[13px] text-muted">{m.status}</p>
              </div>
              <button
                type="button"
                onClick={() =>
                  onActionNotice?.(`Contacting ${m.id} (${m.name}) via hospital desk (C06).`)
                }
                className="h-[36px] cursor-pointer rounded-[8px] border border-border px-3 text-[13px] font-semibold text-ink hover:bg-surface"
              >
                Contact
              </button>
            </div>
          ))}

          <div className="flex flex-wrap gap-2.5 pt-2">
            <button
              type="button"
              onClick={confirmUnit}
              disabled={closed || unitsConfirmed >= 3}
              className="h-[44px] cursor-pointer rounded-[10px] bg-brand px-4 text-[14px] font-semibold text-white hover:bg-brand-hover disabled:opacity-50"
            >
              Confirm unit (C15)
            </button>
            <button
              type="button"
              onClick={promoteStandby}
              className="h-[44px] cursor-pointer rounded-[10px] border border-border bg-white px-4 text-[14px] font-semibold text-ink hover:bg-surface"
            >
              Promote standby (C11)
            </button>
            <button
              type="button"
              onClick={() =>
                onActionNotice?.('Outreach expanded to 10 km (C12). Supervisor notified (C20).')
              }
              className="h-[44px] cursor-pointer rounded-[10px] border border-border bg-white px-4 text-[14px] font-semibold text-ink hover:bg-surface"
            >
              Expand outreach (C12)
            </button>
            <button
              type="button"
              onClick={() => {
                setClosed(true)
                onActionNotice?.('Request REQ101 closed (C16 / C22).')
              }}
              className="h-[44px] cursor-pointer rounded-[10px] border border-brand/30 bg-soft-crimson px-4 text-[14px] font-semibold text-brand"
            >
              Close request (C16)
            </button>
          </div>
        </div>

        <div className="lg:col-span-6">
          <h2 className="mb-3 text-[18px] font-bold text-ink">
            Coordination map (C02)
          </h2>
          <RequestMapCard
            activeRequestId="bayview-hospital"
            radiusLabel={`Within ${radius}`}
            heightClass="h-[360px]"
          />
        </div>
      </div>
    </>
  )
}
