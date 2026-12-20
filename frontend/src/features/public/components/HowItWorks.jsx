import { HOW_IT_WORKS_STEPS } from '../../../data/mockData'

export default function HowItWorks() {
  return (
    <section
      id="how-it-works"
      className="scroll-mt-20 bg-surface py-14 sm:py-16 lg:min-h-[365px] lg:py-[55px]"
      aria-labelledby="how-it-works-heading"
    >
      <div className="mx-auto max-w-[1440px] px-5 sm:px-8 lg:px-20">
        <h2
          id="how-it-works-heading"
          className="text-[30px] font-bold leading-tight text-ink sm:text-[36px]"
        >
          How BloodFlow works
        </h2>

        <div className="mt-12 grid grid-cols-1 gap-10 md:grid-cols-3 md:gap-8 lg:gap-14">
          {HOW_IT_WORKS_STEPS.map((step) => (
            <div key={step.number} className="max-w-[350px]">
              <p className="text-[18px] font-bold text-brand">{step.number}</p>
              <h3 className="mt-4 text-[22px] font-bold leading-snug text-ink sm:text-[23px]">
                {step.title}
              </h3>
              <p className="mt-3 text-[16px] leading-[25px] text-muted sm:text-[17px]">
                {step.description}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
