import { useEffect, useRef, useState } from 'react'

const BASE = import.meta.env.BASE_URL

const MEDIA = {
  poster: `${BASE}assets/video/bloodflow-hero-poster.webp`,
  desktopWebm: `${BASE}assets/video/bloodflow-hero-desktop.webm`,
  desktopMp4: `${BASE}assets/video/bloodflow-hero-desktop.mp4`,
  mobileWebm: `${BASE}assets/video/bloodflow-hero-mobile.webm`,
  mobileMp4: `${BASE}assets/video/bloodflow-hero-mobile.mp4`,
}

function shouldUsePosterOnly() {
  if (typeof window === 'undefined') return false
  if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
    return true
  }
  const connection =
    navigator.connection ||
    navigator.mozConnection ||
    navigator.webkitConnection
  if (connection) {
    if (connection.saveData) return true
    if (
      connection.effectiveType === 'slow-2g' ||
      connection.effectiveType === '2g'
    ) {
      return true
    }
  }
  return false
}

/**
 * HeroVideo — lightweight native HTML5 looping background video.
 * - Uses only one viewport variant (mobile vs desktop) to avoid extra downloads.
 * - WebM VP9 primary source with H.264 MP4 fallback.
 * - Pauses offscreen (IntersectionObserver) and when the tab is hidden.
 * - Falls back to optimized WebP poster for reduced motion, save-data, or autoplay errors.
 */
export default function HeroVideo({ className = '' }) {
  const containerRef = useRef(null)
  const videoRef = useRef(null)
  const isInViewportRef = useRef(true)

  const [posterOnly, setPosterOnly] = useState(shouldUsePosterOnly)
  const [isMobile, setIsMobile] = useState(() =>
    typeof window !== 'undefined'
      ? window.matchMedia('(max-width: 767px)').matches
      : false
  )
  const [videoReady, setVideoReady] = useState(false)
  const [autoplayFailed, setAutoplayFailed] = useState(false)

  // Listen for reduced-motion & viewport width changes
  useEffect(() => {
    const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)')
    const mobileQuery = window.matchMedia('(max-width: 767px)')

    const handleMotionChange = () => setPosterOnly(shouldUsePosterOnly())
    const handleMobileChange = (e) => setIsMobile(e.matches)

    motionQuery.addEventListener?.('change', handleMotionChange)
    mobileQuery.addEventListener?.('change', handleMobileChange)

    return () => {
      motionQuery.removeEventListener?.('change', handleMotionChange)
      mobileQuery.removeEventListener?.('change', handleMobileChange)
    }
  }, [])

  // Manage playback via IntersectionObserver + tab visibility
  useEffect(() => {
    if (posterOnly) return undefined
    const video = videoRef.current
    const container = containerRef.current
    if (!video || !container) return undefined

    video.playbackRate = 1.0

    const tryPlay = () => {
      if (document.hidden || !isInViewportRef.current) return
      const playPromise = video.play()
      if (playPromise !== undefined) {
        playPromise
          .then(() => setAutoplayFailed(false))
          .catch(() => setAutoplayFailed(true))
      }
    }

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0]
        isInViewportRef.current = entry.isIntersecting
        if (entry.isIntersecting && !document.hidden) {
          tryPlay()
        } else {
          video.pause()
        }
      },
      { threshold: 0.05 }
    )
    observer.observe(container)

    const handleVisibility = () => {
      if (document.hidden) {
        video.pause()
      } else if (isInViewportRef.current) {
        tryPlay()
      }
    }
    document.addEventListener('visibilitychange', handleVisibility)

    return () => {
      observer.disconnect()
      document.removeEventListener('visibilitychange', handleVisibility)
      video.pause()
    }
  }, [posterOnly, isMobile])

  const webmSrc = isMobile ? MEDIA.mobileWebm : MEDIA.desktopWebm
  const mp4Src = isMobile ? MEDIA.mobileMp4 : MEDIA.desktopMp4
  const showPosterOnly = posterOnly || autoplayFailed

  return (
    <div
      ref={containerRef}
      className={`pointer-events-none select-none overflow-hidden bg-white ${className}`}
      aria-hidden="true"
    >
      {/* Always-available WebP poster underneath to prevent flicker/CLS */}
      <img
        src={MEDIA.poster}
        alt=""
        className={`h-full w-full object-cover object-right transition-opacity duration-500 ${
          !showPosterOnly && videoReady ? 'opacity-0' : 'opacity-100'
        }`}
        loading="eager"
        decoding="async"
        draggable={false}
      />

      {!showPosterOnly && (
        <video
          ref={videoRef}
          key={isMobile ? 'mobile' : 'desktop'}
          autoPlay
          muted
          loop
          playsInline
          controls={false}
          disablePictureInPicture
          disableRemotePlayback
          preload="metadata"
          poster={MEDIA.poster}
          onCanPlay={() => setVideoReady(true)}
          onError={() => setAutoplayFailed(true)}
          className={`absolute inset-0 h-full w-full object-cover object-right transition-opacity duration-500 ${
            videoReady ? 'opacity-100' : 'opacity-0'
          }`}
        >
          <source src={mp4Src} type="video/mp4" />
          <source src={webmSrc} type="video/webm" />
        </video>
      )}
    </div>
  )
}
