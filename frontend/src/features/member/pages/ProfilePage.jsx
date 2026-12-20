import { useState } from 'react'
import { useAuth } from '../../auth/components/AuthContext'

export default function ProfilePage({ onActionNotice }) {
  const { draft, updateDraft } = useAuth()
  const [fullName, setFullName] = useState(draft.fullName)
  const [email, setEmail] = useState(draft.email)
  const [phone, setPhone] = useState(draft.phone)
  const [area, setArea] = useState(draft.area)

  const handleSave = (e) => {
    e.preventDefault()
    updateDraft({ fullName, email, phone, area })
    onActionNotice?.('Personal details updated (demo).')
  }

  return (
    <>
      <h1 className="text-[30px] font-bold text-ink sm:text-[34px]">
        My profile
      </h1>
      <p className="mt-2 text-[16px] text-muted">
        Manage your personal details and general area. Your phone number stays private unless you consent.
      </p>

      <form
        onSubmit={handleSave}
        className="mt-8 max-w-[660px] space-y-5 rounded-[16px] bg-surface p-6"
      >
        <div>
          <label
            htmlFor="prof-name"
            className="block text-[14px] font-semibold text-muted"
          >
            Full name
          </label>
          <input
            id="prof-name"
            type="text"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            className="mt-2 h-[52px] w-full rounded-[9px] border border-border bg-white px-4 text-[16px] text-ink focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/15"
          />
        </div>

        <div>
          <label
            htmlFor="prof-email"
            className="block text-[14px] font-semibold text-muted"
          >
            Email
          </label>
          <input
            id="prof-email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="mt-2 h-[52px] w-full rounded-[9px] border border-border bg-white px-4 text-[16px] text-ink focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/15"
          />
        </div>

        <div>
          <label
            htmlFor="prof-phone"
            className="block text-[14px] font-semibold text-muted"
          >
            Phone number
          </label>
          <input
            id="prof-phone"
            type="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            className="mt-2 h-[52px] w-full rounded-[9px] border border-border bg-white px-4 text-[16px] text-ink focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/15"
          />
        </div>

        <div>
          <label
            htmlFor="prof-area"
            className="block text-[14px] font-semibold text-muted"
          >
            General area
          </label>
          <input
            id="prof-area"
            type="text"
            value={area}
            onChange={(e) => setArea(e.target.value)}
            className="mt-2 h-[52px] w-full rounded-[9px] border border-border bg-white px-4 text-[16px] text-ink focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/15"
          />
        </div>

        <button
          type="submit"
          className="flex h-[52px] w-full cursor-pointer items-center justify-center rounded-[10px] bg-brand text-[15px] font-semibold text-white hover:bg-brand-hover sm:w-[200px]"
        >
          Save details
        </button>
      </form>
    </>
  )
}
