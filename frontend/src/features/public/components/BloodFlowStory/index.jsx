import { useCallback, useRef, useState } from 'react'
import BloodFlow3D from './BloodFlow3D'
import StoryContent, { STORY_STAGES, getStageIndexForSample } from './StoryContent'
import './story.css'

const TOTAL_SAMPLES = 469

export default function BloodFlowStory() {
  const trackRef = useRef(null)
  const [activeIndex, setActiveIndex] = useState(0)
  const [staticMode, setStaticMode] = useState(false)

  // Updates React state ONLY when the active story stage actually changes
  const handleSampleChange = useCallback((sample) => {
    const nextIdx = getStageIndexForSample(sample)
    setActiveIndex((prev) => (prev === nextIdx ? prev : nextIdx))
  }, [])

  const handleFallbackMode = useCallback((isStatic) => {
    setStaticMode(isStatic)
  }, [])

  const handleJumpToStage = useCallback((idx) => {
    const track = trackRef.current
    const targetStage = STORY_STAGES[idx]
    if (!track || !targetStage) return

    const midpoint = (targetStage.range[0] + targetStage.range[1]) / 2
    const fraction = midpoint / TOTAL_SAMPLES
    const rect = track.getBoundingClientRect()
    const trackTop = window.scrollY + rect.top
    const scrollable = Math.max(1, rect.height - window.innerHeight + 80)
    window.scrollTo({
      top: Math.max(0, trackTop + fraction * scrollable - 80),
      behavior: 'smooth',
    })
  }, [])

  const handleSkipStory = useCallback(() => {
    const nextSection = document.getElementById('nearby-requests')
    if (nextSection) {
      nextSection.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }
  }, [])

  return (
    <section
      id="top"
      ref={trackRef}
      aria-labelledby="hero-heading"
      className={`bf-story-track ${staticMode ? 'bf-story-track--static' : ''}`}
    >
      <div className="bf-story-sticky">
        <div className="bf-story-inner">
          <StoryContent
            activeIndex={activeIndex}
            onJumpToStage={handleJumpToStage}
            onSkipStory={handleSkipStory}
            staticMode={staticMode}
          />

          <div className="bf-story-stage">
            <BloodFlow3D
              trackRef={trackRef}
              ivOnly={false}
              onSampleChange={handleSampleChange}
              onFallbackMode={handleFallbackMode}
            />
          </div>
        </div>
      </div>
    </section>
  )
}
