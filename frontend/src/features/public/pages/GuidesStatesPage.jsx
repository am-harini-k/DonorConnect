import { Link } from 'react-router-dom'
import PublicPageShell from '../../../components/layout/PublicPageShell'

const STATES = [
  ['X01', 'Loading requests'],
  ['X02', 'No nearby donors'],
  ['X03', 'No requests nearby'],
  ['X04', 'Empty waiting list'],
  ['X05', 'Last place filled'],
  ['X06', 'Already committed'],
  ['X07', 'Reply already received'],
  ['X08', 'Possible duplicate'],
  ['X09', 'Location unavailable'],
  ['X10', 'Notifications paused'],
  ['X11', 'Upload failed'],
  ['X12', 'Verification declined'],
  ['X13', 'You are offline'],
  ['X14', 'Updates interrupted'],
  ['X15', 'Reconnecting'],
  ['X16', 'Deadline passed'],
  ['X17', 'Outreach paused'],
  ['X18', 'Manual review needed'],
  ['X19', 'Session expired'],
  ['X20', 'Access restricted'],
  ['X21', 'Already fulfilled'],
]

export default function GuidesStatesPage() {
  return (
    <PublicPageShell
      eyebrow="Prototype Guide & Recovery • H01 / H02 / X01–X21"
      title="Prototype guide & system states"
      subtitle="Quick directory of all implemented flows and fallback/error/recovery states from the Figma specification."
    >
      <div className="mb-8 flex flex-wrap gap-3">
        <Link to="/dashboard" className="rounded-[10px] bg-brand px-5 py-2.5 text-[14px] font-semibold text-white">Member Portal</Link>
        <Link to="/dashboard/request/new" className="rounded-[10px] border border-border bg-white px-5 py-2.5 text-[14px] font-semibold text-ink">Requester Flow (R)</Link>
        <Link to="/dashboard/donate/bayview-hospital" className="rounded-[10px] border border-border bg-white px-5 py-2.5 text-[14px] font-semibold text-ink">Donor Flow (D)</Link>
        <Link to="/hospital" className="rounded-[10px] border border-border bg-white px-5 py-2.5 text-[14px] font-semibold text-ink">Hospital Portal (S)</Link>
        <Link to="/hospital/coordination" className="rounded-[10px] border border-border bg-white px-5 py-2.5 text-[14px] font-semibold text-ink">Coordination Ops (C)</Link>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {STATES.map(([code, label]) => (
          <div
            key={code}
            className="rounded-[12px] border border-border bg-surface p-4"
          >
            <p className="text-[12px] font-bold text-brand">{code}</p>
            <p className="mt-1 text-[15px] font-semibold text-ink">{label}</p>
          </div>
        ))}
      </div>
    </PublicPageShell>
  )
}
