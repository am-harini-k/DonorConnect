import { useState } from 'react'
import SectionReveal from '../../../components/common/SectionReveal'
import HeroSection from '../components/HeroSection'
import NearbyRequests from '../components/NearbyRequests'
import DonorSearch from '../components/DonorSearch'
import HowItWorks from '../components/HowItWorks'
import FAQ from '../components/FAQ'
import Footer from '../../../components/layout/Footer'

export default function LandingPage({ onActionNotice }) {
  const [selectedBloodGroup, setSelectedBloodGroup] = useState('A+')

  return (
    <>
      <HeroSection />
      <SectionReveal direction="right">
        <NearbyRequests selectedBloodGroup={selectedBloodGroup} />
      </SectionReveal>
      <SectionReveal direction="left">
        <DonorSearch
          selectedBloodGroup={selectedBloodGroup}
          onSelectBloodGroup={setSelectedBloodGroup}
        />
      </SectionReveal>
      <SectionReveal direction="right">
        <HowItWorks />
      </SectionReveal>
      <SectionReveal direction="up">
        <FAQ onActionNotice={onActionNotice} />
      </SectionReveal>
      <Footer onActionNotice={onActionNotice} />
    </>
  )
}
