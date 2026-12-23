import { useEffect, useRef } from 'react'

const DEFAULT_BASE = `${import.meta.env.BASE_URL}bloodflow/`

function createCanvas2DBackend(canvas) {
  const ctx = canvas.getContext('2d', { alpha: false })
  if (!ctx) return null
  function drawTile(img, index) {
    ctx.drawImage(
      img,
      (index % 3) * 384,
      Math.floor(index / 3) * 360,
      384,
      360,
      0,
      0,
      384,
      360
    )
  }
  return {
    draw(a, b, i, j, k) {
      ctx.globalAlpha = 1
      drawTile(a, i)
      ctx.globalAlpha = k
      drawTile(b, j)
    },
    remove() {},
    dispose() {},
  }
}

function createRenderCanvas() {
  const c = document.createElement('canvas')
  c.width = 384
  c.height = 360
  c.style.cssText = 'width:100%;height:100%;display:block;visibility:hidden'
  return c
}

/**
 * BloodFlow3D — scroll-controlled sprite-sheet interpolator.
 * - Uses Three.js WebGL shader on desktop (> 760px) via dynamic import.
 * - Falls back to Canvas 2D on mobile or when WebGL2 is unavailable/fails.
 * - Recreates the canvas cleanly if WebGL init fails after context creation.
 * - Uses static poster only for prefers-reduced-motion or Save-Data.
 * - Emits onSampleChange(sample) ONLY when integer/threshold updates are needed
 *   so parent components avoid per-frame React re-renders.
 */
export default function BloodFlow3D({
  trackRef,
  ivOnly = false,
  base = DEFAULT_BASE,
  className = '',
  onSampleChange,
  onFallbackMode,
}) {
  const hostRef = useRef(null)
  const onSampleChangeRef = useRef(onSampleChange)
  const onFallbackModeRef = useRef(onFallbackMode)

  useEffect(() => {
    onSampleChangeRef.current = onSampleChange
  }, [onSampleChange])

  useEffect(() => {
    onFallbackModeRef.current = onFallbackMode
  }, [onFallbackMode])

  useEffect(() => {
    const el = hostRef.current
    const track = trackRef?.current
    if (!el || !track) return undefined

    const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)')
    let cleanup = () => {}

    function isConstrained() {
      const connection =
        navigator.connection ||
        navigator.mozConnection ||
        navigator.webkitConnection
      return Boolean(motionQuery.matches || connection?.saveData)
    }

    function setup() {
      cleanup()
      const constrained = isConstrained()
      onFallbackModeRef.current?.(constrained)
      if (constrained) {
        onSampleChangeRef.current?.(ivOnly ? 290 : 0)
        return
      }

      let canvas = createRenderCanvas()
      el.append(canvas)

      let alive = true
      let visible = false
      let backend = null
      let initializing = false
      let raf = 0
      let prev = 0
      let current
      let target = 0
      let lastDrawn = -1
      let lastReportedSample = -1

      const images = new Map()
      const pending = new Set()
      const failed = new Set()
      const start = ivOnly ? 290 : 0
      const end = ivOnly ? 386 : 469
      const minSheet = Math.floor(start / 9)
      const maxSheet = Math.floor(end / 9)

      function reportSample(sampleValue) {
        const rounded = Math.max(start, Math.min(end, Math.round(sampleValue)))
        if (rounded !== lastReportedSample) {
          lastReportedSample = rounded
          onSampleChangeRef.current?.(rounded)
        }
      }

      function wake() {
        if (alive && visible && !document.hidden && !raf) {
          raf = requestAnimationFrame(step)
        }
      }

      function fetchSheet(id) {
        if (
          id < minSheet ||
          id > maxSheet ||
          images.has(id) ||
          pending.has(id) ||
          failed.has(id) ||
          pending.size >= 3
        ) {
          return
        }
        pending.add(id)
        const img = new Image()
        img.decoding = 'async'
        img.onload = () => {
          if (!alive) return
          pending.delete(id)
          images.set(id, img)
          wake()
        }
        img.onerror = () => {
          pending.delete(id)
          failed.add(id)
          wake()
        }
        img.src = `${base}${id}.webp`
      }

      function switchTo2DFallback() {
        if (!alive) return
        try {
          backend?.dispose()
        } catch {
          // Ignore disposal errors on failed WebGL backend
        }
        // Recreate canvas cleanly because a canvas bound to WebGL cannot get a 2D context
        canvas.removeEventListener('webglcontextlost', handleContextLost)
        canvas.remove()
        canvas = createRenderCanvas()
        el.append(canvas)
        backend = createCanvas2DBackend(canvas)
        lastDrawn = -1
        if (backend) {
          wake()
        }
      }

      function handleContextLost(e) {
        e.preventDefault()
        if (!alive) return
        canvas.style.visibility = 'hidden'
        switchTo2DFallback()
      }

      function step(now) {
        raf = 0
        if (!alive || !visible || document.hidden || !backend) return

        const dt = Math.min(64, now - (prev || now - 16))
        prev = now
        current += (target - current) * (1 - Math.exp(-dt / 80))
        if (Math.abs(current - target) < 0.025) current = target

        const x = Math.floor(current)
        const y = Math.min(end, x + 1)
        const a = Math.floor(x / 9)
        const b = Math.floor(y / 9)

        for (const [sheetId, img] of images) {
          if (Math.abs(sheetId - a) > 1) {
            backend.remove(img)
            images.delete(sheetId)
          }
        }

        fetchSheet(a)
        fetchSheet(b)

        if (images.has(a)) {
          const readyB = images.has(b)
          if (lastDrawn !== current) {
            backend.draw(
              images.get(a),
              readyB ? images.get(b) : images.get(a),
              x % 9,
              readyB ? y % 9 : x % 9,
              readyB ? current - x : 0
            )
            canvas.style.visibility = 'visible'
            lastDrawn = readyB ? current : -1
          }
          fetchSheet(a + (target >= current ? 1 : -1))
        }

        if (target !== current) wake()
      }

      function measure() {
        if (!alive) return
        const rect = track.getBoundingClientRect()
        const scrollable = Math.max(1, rect.height - window.innerHeight)
        const navbarOffset = 80
        const rawProgress = (navbarOffset - rect.top) / Math.max(1, scrollable + navbarOffset)
        const clamped = Math.max(0, Math.min(1, rawProgress))
        target = start + (end - start) * clamped
        if (current === undefined || !visible) current = target
        reportSample(target)
        wake()
      }

      async function initBackend() {
        if (initializing || backend || !alive) return
        initializing = true
        const isMobile = window.matchMedia('(max-width: 760px)').matches

        if (isMobile) {
          backend = createCanvas2DBackend(canvas)
          wake()
          return
        }

        let glContext = null
        try {
          const mod = await import('./gpu.js')
          if (!alive) return
          glContext = canvas.getContext('webgl2', { powerPreference: 'low-power' })
          if (glContext) {
            backend = mod.gpu(canvas, glContext)
          } else {
            backend = createCanvas2DBackend(canvas)
          }
        } catch {
          if (!alive) return
          if (glContext) {
            switchTo2DFallback()
          } else {
            backend = createCanvas2DBackend(canvas)
          }
        }
        wake()
      }

      const observer = new IntersectionObserver(
        ([entry]) => {
          visible = entry.isIntersecting
          if (visible) {
            measure()
            initBackend()
          } else {
            prev = 0
            cancelAnimationFrame(raf)
            raf = 0
          }
        },
        { rootMargin: '160px' }
      )
      observer.observe(el)

      const resizeObserver = new ResizeObserver(measure)
      resizeObserver.observe(track)

      window.addEventListener('scroll', measure, { passive: true })
      window.addEventListener('resize', measure)
      document.addEventListener('visibilitychange', measure)
      canvas.addEventListener('webglcontextlost', handleContextLost)

      cleanup = () => {
        alive = false
        cancelAnimationFrame(raf)
        raf = 0
        observer.disconnect()
        resizeObserver.disconnect()
        window.removeEventListener('scroll', measure)
        window.removeEventListener('resize', measure)
        document.removeEventListener('visibilitychange', measure)
        canvas.removeEventListener('webglcontextlost', handleContextLost)
        try {
          backend?.dispose()
        } catch {
          // Ignore disposal errors
        }
        images.clear()
        pending.clear()
        failed.clear()
        canvas.remove()
      }
    }

    setup()
    motionQuery.addEventListener?.('change', setup)
    return () => {
      motionQuery.removeEventListener?.('change', setup)
      cleanup()
    }
  }, [base, trackRef, ivOnly])

  const posterFile = ivOnly ? 'iv.webp' : 'poster.webp'

  return (
    <div
      ref={hostRef}
      className={className}
      aria-hidden="true"
      style={{
        width: '100%',
        aspectRatio: '384 / 360',
        pointerEvents: 'none',
        background: `#ffffff url("${base}${posterFile}") center / contain no-repeat`,
      }}
    />
  )
}
