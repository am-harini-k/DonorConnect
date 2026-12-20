import { useState } from 'react'
import { Link } from 'react-router-dom'
import PublicPageShell from '../../../components/layout/PublicPageShell'

export default function SupportPage() {
  const [form, setForm] = useState({ name: '', email: '', message: '' })
  const [submitted, setSubmitted] = useState(false)

  const handleSubmit = (e) => {
    e.preventDefault()
    if (!form.name.trim() || !form.email.trim() || !form.message.trim()) return
    setSubmitted(true)
  }

  if (submitted) {
    return (
      <PublicPageShell
        title="Message received"
        subtitle="Demo submission saved locally. No external email or backend request was sent."
      >
        <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12 lg:gap-10">
          <div className="flex flex-col justify-between rounded-[18px] bg-surface p-6 sm:p-[26px] lg:col-span-6 lg:min-h-[420px]">
            <div>
              <span className="inline-flex h-[34px] items-center rounded-[10px] bg-verified-bg px-4 text-[13px] font-semibold text-verified">
                Received
              </span>
              <h2 className="mt-5 text-[24px] font-bold text-ink">
                Thanks, {form.name}
              </h2>
              <p className="mt-3 text-[16px] leading-[25px] text-muted">
                In the live release, our coordination desk will reply to{' '}
                <span className="font-semibold text-ink">{form.email}</span>{' '}
                regarding your message.
              </p>
            </div>

            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Link
                to="/"
                className="flex h-[52px] items-center justify-center rounded-[10px] bg-brand px-7 text-[15px] font-semibold text-white transition-colors hover:bg-brand-hover active:bg-brand-active"
              >
                Back to home
              </Link>
              <button
                type="button"
                onClick={() => {
                  setForm({ name: '', email: '', message: '' })
                  setSubmitted(false)
                }}
                className="flex h-[52px] cursor-pointer items-center justify-center rounded-[10px] border border-border bg-white px-7 text-[15px] font-semibold text-ink transition-colors hover:bg-surface"
              >
                Send another
              </button>
            </div>
          </div>

          <div className="overflow-hidden rounded-[16px] bg-surface lg:col-span-6">
            <img
              src="/assets/illustrations/phone-verification.png"
              alt="Verification confirmation illustration"
              className="aspect-[4/3] w-full object-cover object-center lg:h-[420px] lg:aspect-auto"
            />
          </div>
        </div>
      </PublicPageShell>
    )
  }

  return (
    <PublicPageShell
      title="Contact support"
      subtitle="Questions about coordinating a blood request or using BloodFlow? Send us a demo message."
    >
      <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12 lg:gap-10">
        <form
          onSubmit={handleSubmit}
          className="flex flex-col justify-between rounded-[18px] bg-surface p-6 sm:p-[26px] lg:col-span-6 lg:min-h-[490px]"
        >
          <div className="space-y-5">
            <div>
              <label
                htmlFor="support-name"
                className="block text-[14px] font-semibold text-muted"
              >
                Your name
              </label>
              <input
                id="support-name"
                type="text"
                required
                value={form.name}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, name: e.target.value }))
                }
                placeholder="Enter your name"
                className="mt-2 h-[52px] w-full rounded-[9px] border border-border bg-white px-4 text-[16px] text-ink placeholder:text-muted/60 focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/15"
              />
            </div>

            <div>
              <label
                htmlFor="support-email"
                className="block text-[14px] font-semibold text-muted"
              >
                Email address
              </label>
              <input
                id="support-email"
                type="email"
                required
                value={form.email}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, email: e.target.value }))
                }
                placeholder="you@example.com"
                className="mt-2 h-[52px] w-full rounded-[9px] border border-border bg-white px-4 text-[16px] text-ink placeholder:text-muted/60 focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/15"
              />
            </div>

            <div>
              <label
                htmlFor="support-message"
                className="block text-[14px] font-semibold text-muted"
              >
                Message
              </label>
              <textarea
                id="support-message"
                rows={4}
                required
                value={form.message}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, message: e.target.value }))
                }
                placeholder="How can we help?"
                className="mt-2 w-full rounded-[9px] border border-border bg-white p-4 text-[16px] text-ink placeholder:text-muted/60 focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/15"
              />
            </div>
          </div>

          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <button
              type="submit"
              className="flex h-[52px] cursor-pointer items-center justify-center rounded-[10px] bg-brand px-8 text-[15px] font-semibold text-white transition-colors hover:bg-brand-hover active:bg-brand-active"
            >
              Send message
            </button>
            <Link
              to="/"
              className="flex h-[52px] items-center justify-center rounded-[10px] border border-border bg-white px-8 text-[15px] font-semibold text-ink transition-colors hover:bg-surface"
            >
              Back to home
            </Link>
          </div>
        </form>

        <div className="overflow-hidden rounded-[16px] bg-surface lg:col-span-6">
          <img
            src="/assets/illustrations/email-verification.png"
            alt="Heart envelope illustration representing support messages"
            className="aspect-[4/3] w-full object-cover object-center lg:h-[490px] lg:aspect-auto"
          />
        </div>
      </div>
    </PublicPageShell>
  )
}
