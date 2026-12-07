import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { useLocation, useOutlet } from 'react-router-dom'
import { prefersReducedMotion } from '../../hooks/useMotion'

const EASE = 'cubic-bezier(0.22, 1, 0.36, 1)'

function applyScrollReset(scrollMode, hash) {
  if (hash) {
    const target = document.getElementById(hash.slice(1))
    if (target) {
      target.scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth', block: 'start' })
      return
    }
  }
  if (scrollMode === 'top') {
    window.scrollTo({ top: 0, behavior: 'instant' })
  } else if (scrollMode === 'smooth-subroute' && window.scrollY > 140) {
    window.scrollTo({ top: 0, behavior: prefersReducedMotion() ? 'auto' : 'smooth' })
  }
}

export default function AnimatedOutlet({
  transitionKey,
  scrollMode = 'top',
  exitMs = 130,
  enterMs = 310,
  className = '',
}) {
  const currentOutlet = useOutlet()
  const { hash } = useLocation()
  const containerRef = useRef(null)
  const animRef = useRef(null)
  const exitTimerRef = useRef(null)
  const firstRenderRef = useRef(true)

  const [stage, setStage] = useState(() => ({
    key: transitionKey,
    outlet: currentOutlet,
    phase: 'idle',
  }))

  // Sinkronkan konten outlet saat parameter berubah dalam route key yang sama.
  const displayedOutlet = stage.key === transitionKey ? currentOutlet : stage.outlet

  useEffect(() => {
    if (stage.key === transitionKey) return

    if (exitTimerRef.current) {
      window.clearTimeout(exitTimerRef.current)
      exitTimerRef.current = null
    }

    if (prefersReducedMotion()) {
      applyScrollReset(scrollMode, hash)
      setStage({ key: transitionKey, outlet: currentOutlet, phase: 'idle' })
      return
    }

    const el = containerRef.current
    if (animRef.current) {
      animRef.current.cancel()
      animRef.current = null
    }

    if (el && typeof el.animate === 'function') {
      animRef.current = el.animate(
        [
          { opacity: 1, transform: 'translate3d(0, 0, 0)' },
          { opacity: 0, transform: 'translate3d(0, -4px, 0)' },
        ],
        { duration: exitMs, easing: EASE, fill: 'forwards' },
      )
    }

    exitTimerRef.current = window.setTimeout(() => {
      exitTimerRef.current = null
      applyScrollReset(scrollMode, hash)
      setStage({ key: transitionKey, outlet: currentOutlet, phase: 'enter' })
    }, exitMs)

    return () => {
      if (exitTimerRef.current) {
        window.clearTimeout(exitTimerRef.current)
        exitTimerRef.current = null
      }
    }
  }, [transitionKey, stage.key, currentOutlet, exitMs, scrollMode, hash])

  useLayoutEffect(() => {
    if (firstRenderRef.current) {
      firstRenderRef.current = false
      return
    }
    if (stage.phase !== 'enter' || prefersReducedMotion()) return

    const el = containerRef.current
    if (!el || typeof el.animate !== 'function') {
      setStage((prev) => (prev.phase === 'enter' ? { ...prev, phase: 'idle' } : prev))
      return
    }

    if (animRef.current) {
      animRef.current.cancel()
      animRef.current = null
    }

    // Tidak memakai fill: 'forwards' agar transform kembali ke 'none' dan sticky tetap bekerja.
    const anim = el.animate(
      [
        { opacity: 0, transform: 'translate3d(0, 8px, 0)' },
        { opacity: 1, transform: 'translate3d(0, 0, 0)' },
      ],
      { duration: enterMs, easing: EASE },
    )
    animRef.current = anim

    const done = () => {
      if (animRef.current === anim) animRef.current = null
      setStage((prev) => (prev.phase === 'enter' ? { ...prev, phase: 'idle' } : prev))
    }
    anim.onfinish = done
    anim.oncancel = done
  }, [stage.key, stage.phase, enterMs])

  return (
    <div ref={containerRef} className={className}>
      {displayedOutlet}
    </div>
  )
}
