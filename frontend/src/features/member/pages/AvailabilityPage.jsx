import { useAuth } from '../../auth/components/AuthContext'
import { BLOOD_GROUPS, LOCATION_OPTIONS } from '../../../data/mockData'

export default function AvailabilityPage({ onActionNotice }) {
  const { draft, updateDraft } = useAuth()

  return (
    <>
      <h1 className="text-[30px] font-bold text-ink sm:text-[34px]">
        Availability & alerts
      </h1>
      <p className="mt-2 text-[16px] text-muted">
        Activate or pause your optional donor availability and local emergency alerts anytime.
      </p>

      <div className="mt-8 max-w-[660px] space-y-5">
        {/* Availability toggle */}
        <div className="rounded-[16px] bg-surface p-6">
          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="text-[17px] font-bold text-ink">
                Donation availability
              </p>
              <p className="mt-1 text-[14px] text-muted">
                Let nearby hospitals match you for eligible requests.
              </p>
            </div>
            <span
              className={`inline-flex h-[32px] items-center rounded-[10px] px-3.5 text-[13px] font-semibold ${
                draft.availableToDonate
                  ? 'bg-verified-bg text-verified'
                  : 'bg-white text-muted border border-border'
              }`}
            >
              {draft.availableToDonate ? 'Active' : 'Paused'}
            </span>
          </div>

          <div className="mt-4 grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => updateDraft({ availableToDonate: true })}
              className={`h-[46px] cursor-pointer rounded-[10px] text-[14px] font-semibold transition-colors ${
                draft.availableToDonate
                  ? 'bg-brand text-white'
                  : 'border border-border bg-white text-ink hover:bg-surface'
              }`}
            >
              Activate availability
            </button>
            <button
              type="button"
              onClick={() => updateDraft({ availableToDonate: false })}
              className={`h-[46px] cursor-pointer rounded-[10px] text-[14px] font-semibold transition-colors ${
                !draft.availableToDonate
                  ? 'bg-brand text-white'
                  : 'border border-border bg-white text-ink hover:bg-surface'
              }`}
            >
              Pause availability
            </button>
          </div>
        </div>

        {/* Blood group (optional) */}
        <div className="rounded-[16px] bg-surface p-6">
          <p className="text-[17px] font-bold text-ink">
            Blood group (optional)
          </p>
          <div className="mt-4 grid grid-cols-4 gap-2.5">
            {BLOOD_GROUPS.map((group) => (
              <button
                key={group}
                type="button"
                onClick={() => updateDraft({ bloodGroup: group })}
                className={`h-[46px] cursor-pointer rounded-[10px] text-[15px] font-semibold transition-colors ${
                  draft.bloodGroup === group
                    ? 'bg-brand text-white'
                    : 'border border-border bg-white text-ink hover:bg-surface'
                }`}
              >
                {group}
              </button>
            ))}
          </div>
        </div>

        {/* Local alerts & radius */}
        <div className="rounded-[16px] bg-surface p-6">
          <label className="flex cursor-pointer items-center justify-between gap-4">
            <div>
              <p className="text-[17px] font-bold text-ink">Local alerts</p>
              <p className="mt-1 text-[14px] text-muted">
                Receive alerts within your selected search distance.
              </p>
            </div>
            <input
              type="checkbox"
              checked={draft.alertsEnabled}
              onChange={(e) => updateDraft({ alertsEnabled: e.target.checked })}
              className="h-5 w-5 accent-brand"
            />
          </label>

          <div className="mt-4">
            <label
              htmlFor="avail-radius"
              className="block text-[14px] font-semibold text-muted"
            >
              Alert radius
            </label>
            <select
              id="avail-radius"
              value={draft.radius}
              onChange={(e) => updateDraft({ radius: e.target.value })}
              className="mt-2 h-[48px] w-full cursor-pointer rounded-[9px] border border-border bg-white px-4 text-[15px] font-medium text-ink focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/15"
            >
              {LOCATION_OPTIONS.map((opt) => (
                <option key={opt.radius} value={opt.radius}>
                  Within {opt.radius}
                </option>
              ))}
            </select>
          </div>
        </div>

        <button
          type="button"
          onClick={() =>
            onActionNotice?.('Donor availability preferences saved (demo).')
          }
          className="flex h-[52px] w-full cursor-pointer items-center justify-center rounded-[10px] bg-brand text-[15px] font-semibold text-white hover:bg-brand-hover sm:w-[220px]"
        >
          Save preferences
        </button>
      </div>
    </>
  )
}
