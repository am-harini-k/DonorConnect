import JourneyHome from '../components/JourneyHome'
import Footer from '../../../components/layout/Footer'

export default function LandingPage({ onActionNotice }) {
  return (
    <>
      <JourneyHome hospitalsHref="/map" />
      <Footer onActionNotice={onActionNotice} />
    </>
  )
}
