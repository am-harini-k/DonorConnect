import { useState } from 'react'
import { Link } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { FAQ_ITEMS } from '../../../data/mockData'

export default function FAQ({ onActionNotice }) {
  const [openId, setOpenId] = useState(null)

  const toggleItem = (id) => {
    setOpenId((prev) => (prev === id ? null : id))
  }

  return (
    <section
      id="faq"
      className="scroll-mt-20 bg-white py-16 sm:py-20 lg:py-[90px]"
      aria-labelledby="faq-heading"
    >
      <div className="mx-auto grid max-w-[1440px] grid-cols-1 items-start gap-12 px-5 sm:px-8 lg:grid-cols-12 lg:gap-16 lg:px-20">
        {/* Left column: Volunteer photo */}
        <div className="lg:col-span-5">
          <div className="overflow-hidden rounded-[20px] bg-surface">
            <img
              src="/assets/photos/donor-and-nurse.png"
              alt="Blood donor speaking with a nurse at a hospital"
              className="aspect-[4/3] w-full object-cover object-center lg:h-[405px] lg:aspect-auto"
            />
          </div>
        </div>

        {/* Right column: Accordion */}
        <div className="lg:col-span-7 lg:pl-6 lg:pt-3">
          <h2
            id="faq-heading"
            className="text-[28px] font-bold leading-tight text-ink sm:text-[33px]"
          >
            Questions about donating
          </h2>

          <div className="mt-9 divide-y divide-border border-b border-border">
            {FAQ_ITEMS.map((item) => {
              const isOpen = openId === item.id
              return (
                <div key={item.id} className="py-5">
                  <button
                    type="button"
                    onClick={() => toggleItem(item.id)}
                    aria-expanded={isOpen}
                    aria-controls={`${item.id}-panel`}
                    className="flex w-full cursor-pointer items-center justify-between gap-4 text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-brand rounded-md"
                  >
                    <span className="text-[17px] font-semibold text-ink sm:text-[18px]">
                      {item.question}
                    </span>
                    <motion.span
                      animate={{ rotate: isOpen ? 45 : 0 }}
                      transition={{ duration: 0.2, ease: 'easeInOut' }}
                      className="flex h-7 w-7 shrink-0 items-center justify-center text-[24px] font-semibold leading-none text-brand"
                      aria-hidden="true"
                    >
                      +
                    </motion.span>
                  </button>

                  <AnimatePresence initial={false}>
                    {isOpen && (
                      <motion.div
                        id={`${item.id}-panel`}
                        role="region"
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.22, ease: 'easeInOut' }}
                        className="overflow-hidden"
                      >
                        <p className="pt-3 pr-8 text-[15px] leading-[24px] text-muted sm:text-[16px]">
                          {item.answer}
                        </p>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              )
            })}
          </div>

          <Link
            to="/register"
            className="mt-10 flex h-[54px] w-full items-center justify-center rounded-[10px] bg-brand text-[15px] font-semibold text-white transition-colors hover:bg-brand-hover active:bg-brand-active sm:w-[210px]"
          >
            Become a donor
          </Link>
        </div>
      </div>
    </section>
  )
}
