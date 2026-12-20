import { useState } from 'react'
import { AVAILABLE_DONORS } from '../../member/data/memberMockData'
import { NEARBY_REQUESTS } from '../../../data/mockData'

const ALERTS_LIST = [
  { id: 'al-1', title: 'REQ101 requires 2 more units', level: 'Urgent', detail: 'Bayview Hospital • A+ • Deadline in 4 hours' },
  { id: 'al-2', title: 'Outreach reminder for REQ102', level: 'Standard', detail: 'City Medical Centre • O− • 2.6 km radius' },
]

const STAFF_MEMBERS = [
  { name: 'Priya S.', role: 'Coordinator (Admin)', status: 'Active' },
  { name: 'Dr. Karthik R.', role: 'Verification Officer', status: 'Active' },
  { name: 'Anitha M.', role: 'Donation Desk', status: 'Invited' },
]

const AUDIT_ENTRIES = [
  { time: '10:42 AM', action: 'Verified REQ101 hospital slip', actor: 'Priya S.' },
  { time: '10:15 AM', action: 'Set outreach radius to 5 km for REQ102', actor: 'Dr. Karthik R.' },
  { time: '09:50 AM', action: 'Confirmed 1 of 3 units for REQ101', actor: 'Anitha M.' },
]

export function DonorsDirectoryPage({ onActionNotice }) {
  return (
    <>
      <p className="text-[13px] font-bold tracking-[0.08em] text-brand uppercase">S08</p>
      <h1 className="mt-1 text-[30px] font-bold text-ink sm:text-[34px]">Volunteer directory</h1>
      <p className="mt-2 text-[16px] text-muted">Registered eligible volunteers near Bayview Hospital.</p>
      <div className="mt-7 space-y-3">
        {AVAILABLE_DONORS.map((d) => (
          <div key={d.id} className="flex flex-col justify-between gap-4 rounded-[14px] border border-border bg-white p-5 sm:flex-row sm:items-center">
            <div className="flex items-center gap-4">
              <div className="flex size-[50px] shrink-0 items-center justify-center rounded-[10px] bg-soft-crimson text-[16px] font-bold text-brand">{d.bloodGroup}</div>
              <div>
                <p className="text-[17px] font-bold text-ink">{d.name}</p>
                <p className="text-[14px] text-muted">{d.area} • {d.distance} • Last donation: {d.lastDonation}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => onActionNotice?.(`Demo invitation sent to ${d.name}.`)}
              className="h-[42px] cursor-pointer rounded-[10px] bg-brand px-5 text-[14px] font-semibold text-white hover:bg-brand-hover"
            >
              Invite donor
            </button>
          </div>
        ))}
      </div>
    </>
  )
}

export function HospitalsListPage() {
  return (
    <>
      <p className="text-[13px] font-bold tracking-[0.08em] text-brand uppercase">S09</p>
      <h1 className="mt-1 text-[30px] font-bold text-ink sm:text-[34px]">Hospital directory</h1>
      <p className="mt-2 text-[16px] text-muted">Partner hospitals and verified donation centres.</p>
      <div className="mt-7 space-y-3">
        {NEARBY_REQUESTS.map((h) => (
          <div key={h.id} className="flex flex-col justify-between gap-2 rounded-[14px] border border-border bg-white p-5 sm:flex-row sm:items-center">
            <div>
              <p className="text-[17px] font-bold text-ink">{h.hospital}</p>
              <p className="text-[14px] text-muted">{h.address} • {h.gate}</p>
            </div>
            <span className="inline-flex h-[32px] items-center rounded-[8px] bg-verified-bg px-3.5 text-[13px] font-semibold text-verified">Verified partner</span>
          </div>
        ))}
      </div>
    </>
  )
}

export function HospitalAlertsPage() {
  return (
    <>
      <p className="text-[13px] font-bold tracking-[0.08em] text-brand uppercase">S10</p>
      <h1 className="mt-1 text-[30px] font-bold text-ink sm:text-[34px]">Alerts</h1>
      <p className="mt-2 text-[16px] text-muted">Items needing coordinator attention.</p>
      <div className="mt-7 space-y-3">
        {ALERTS_LIST.map((a) => (
          <div key={a.id} className="rounded-[14px] border border-border bg-white p-5">
            <div className="flex items-center gap-3">
              <p className="text-[16px] font-bold text-ink">{a.title}</p>
              <span className={`rounded-[6px] px-2.5 py-0.5 text-[12px] font-semibold ${a.level === 'Urgent' ? 'bg-soft-crimson text-brand' : 'bg-surface text-muted'}`}>{a.level}</span>
            </div>
            <p className="mt-1 text-[14px] text-muted">{a.detail}</p>
          </div>
        ))}
      </div>
    </>
  )
}

export function StaffAccessPage({ onActionNotice }) {
  return (
    <>
      <p className="text-[13px] font-bold tracking-[0.08em] text-brand uppercase">S11 / S12</p>
      <h1 className="mt-1 text-[30px] font-bold text-ink sm:text-[34px]">Staff access & permissions</h1>
      <p className="mt-2 text-[16px] text-muted">Restricted to authorised invitations only. No public self-registration.</p>
      <div className="mt-7 space-y-3">
        {STAFF_MEMBERS.map((s) => (
          <div key={s.name} className="flex items-center justify-between rounded-[14px] border border-border bg-white p-5">
            <div>
              <p className="text-[16px] font-bold text-ink">{s.name}</p>
              <p className="text-[14px] text-muted">{s.role}</p>
            </div>
            <span className={`rounded-[8px] px-3 py-1 text-[13px] font-semibold ${s.status === 'Active' ? 'bg-verified-bg text-verified' : 'bg-surface text-muted'}`}>{s.status}</span>
          </div>
        ))}
      </div>
      <button
        type="button"
        onClick={() => onActionNotice?.('Demo invitation link generated (authorised hospital admins only).')}
        className="mt-6 h-[48px] cursor-pointer rounded-[10px] bg-brand px-6 text-[15px] font-semibold text-white hover:bg-brand-hover"
      >
        Invite staff member
      </button>
    </>
  )
}

export function HospitalAnalyticsPage() {
  const stats = [
    { label: 'Fulfilment rate', value: '86%', tone: 'text-verified' },
    { label: 'Avg. match time', value: '18 min', tone: 'text-ink' },
    { label: 'Units confirmed (30d)', value: '42', tone: 'text-brand' },
    { label: 'Active coordinators', value: '3', tone: 'text-ink' },
  ]
  return (
    <>
      <p className="text-[13px] font-bold tracking-[0.08em] text-brand uppercase">S13</p>
      <h1 className="mt-1 text-[30px] font-bold text-ink sm:text-[34px]">Analytics</h1>
      <p className="mt-2 text-[16px] text-muted">Activity summary for Bayview Hospital (demo metrics).</p>
      <div className="mt-7 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map((s) => (
          <div key={s.label} className="rounded-[16px] border border-border bg-white p-5">
            <p className="text-[13px] font-semibold text-muted">{s.label}</p>
            <p className={`mt-2 text-[30px] font-bold ${s.tone}`}>{s.value}</p>
          </div>
        ))}
      </div>
    </>
  )
}

export function AuditLogPage() {
  return (
    <>
      <p className="text-[13px] font-bold tracking-[0.08em] text-brand uppercase">S14</p>
      <h1 className="mt-1 text-[30px] font-bold text-ink sm:text-[34px]">Audit log</h1>
      <p className="mt-2 text-[16px] text-muted">Traceable record of verifications, outreach updates, and confirmed units.</p>
      <div className="mt-7 space-y-3">
        {AUDIT_ENTRIES.map((e) => (
          <div key={e.time} className="flex flex-col justify-between gap-2 rounded-[14px] border border-border bg-white p-5 sm:flex-row sm:items-center">
            <div>
              <p className="text-[15px] font-bold text-ink">{e.action}</p>
              <p className="text-[13px] text-muted">By {e.actor}</p>
            </div>
            <span className="text-[13px] font-semibold text-muted">{e.time}</span>
          </div>
        ))}
      </div>
    </>
  )
}

export function HospitalSettingsPage({ onActionNotice }) {
  const [radius, setRadius] = useState('5 km')
  const [centre, setCentre] = useState('Gate 2, Mission Street')

  return (
    <>
      <p className="text-[13px] font-bold tracking-[0.08em] text-brand uppercase">S15 / K13–K15</p>
      <h1 className="mt-1 text-[30px] font-bold text-ink sm:text-[34px]">Hospital settings</h1>
      <p className="mt-2 text-[16px] text-muted">Search defaults, notification rules, and donation centre details.</p>
      <div className="mt-7 max-w-[620px] space-y-5 rounded-[16px] bg-surface p-6">
        <div>
          <label className="block text-[14px] font-semibold text-muted">Default search radius (K14)</label>
          <select value={radius} onChange={(e) => setRadius(e.target.value)} className="mt-2 h-[48px] w-full rounded-[9px] border border-border bg-white px-4 text-[15px]">
            <option>5 km</option>
            <option>10 km</option>
            <option>15 km</option>
          </select>
        </div>
        <div>
          <label className="block text-[14px] font-semibold text-muted">Donation centre location (K15)</label>
          <input type="text" value={centre} onChange={(e) => setCentre(e.target.value)} className="mt-2 h-[48px] w-full rounded-[9px] border border-border bg-white px-4 text-[15px]" />
        </div>
        <button
          type="button"
          onClick={() => onActionNotice?.('Hospital settings saved (demo).')}
          className="h-[48px] cursor-pointer rounded-[10px] bg-brand px-6 text-[15px] font-semibold text-white hover:bg-brand-hover"
        >
          Save settings
        </button>
      </div>
    </>
  )
}
