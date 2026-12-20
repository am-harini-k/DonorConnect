import { useState } from 'react'
import { MEMBER_MESSAGES } from '../data/memberMockData'

export default function MessagesPage({ onActionNotice }) {
  const [reply, setReply] = useState('')

  const handleSend = (e) => {
    e.preventDefault()
    if (!reply.trim()) return
    onActionNotice?.('Demo reply sent locally (no backend messaging yet).')
    setReply('')
  }

  return (
    <>
      <h1 className="text-[30px] font-bold text-ink sm:text-[34px]">Messages</h1>
      <p className="mt-2 text-[16px] text-muted">
        Direct messages appear only after consent is approved.
      </p>

      <div className="mt-7 space-y-3">
        {MEMBER_MESSAGES.map((msg) => (
          <div
            key={msg.id}
            className={`rounded-[14px] border p-5 ${
              msg.unread
                ? 'border-brand/30 bg-soft-crimson/30'
                : 'border-border bg-white'
            }`}
          >
            <div className="flex items-center justify-between gap-4">
              <p className="text-[16px] font-bold text-ink">{msg.sender}</p>
              <span className="text-[13px] font-medium text-muted">
                {msg.time}
              </span>
            </div>
            <p className="mt-2 text-[15px] text-muted">{msg.preview}</p>
          </div>
        ))}
      </div>

      <form onSubmit={handleSend} className="mt-8 rounded-[14px] bg-surface p-5">
        <label
          htmlFor="quick-reply"
          className="block text-[14px] font-semibold text-muted"
        >
          Send a quick demo reply
        </label>
        <div className="mt-2.5 flex flex-col gap-3 sm:flex-row">
          <input
            id="quick-reply"
            type="text"
            value={reply}
            onChange={(e) => setReply(e.target.value)}
            placeholder="Write a message..."
            className="h-[48px] flex-1 rounded-[9px] border border-border bg-white px-4 text-[15px] text-ink focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/15"
          />
          <button
            type="submit"
            className="h-[48px] cursor-pointer rounded-[10px] bg-brand px-7 text-[15px] font-semibold text-white hover:bg-brand-hover"
          >
            Send reply
          </button>
        </div>
      </form>
    </>
  )
}
