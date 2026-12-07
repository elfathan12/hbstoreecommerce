import { useEffect, useLayoutEffect, useRef, useState } from 'react'

// Utilitas motion ringan (tanpa library): scroll reveal, transisi rute, presence & state scroll.
// Semua animasi hanya memakai transform/opacity dan menghormati prefers-reduced-motion.

export function prefersReducedMotion() {
  if (typeof window === 'undefined' || !window.matchMedia) return false
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

const EASE_OUT = 'cubic-bezier(0.22, 1, 0.36, 1)'

/**
 * Fade + subtle translate-up sebelum browser paint (`useLayoutEffect`) setiap kali `key` berubah
 * agar perpindahan halaman mulus tanpa kedipan 1-frame atau layar kosong.
 */
export function useRouteTransition(ref, key, { skipFirst = false } = {}) {
  const first = useRef(true)
  useLayoutEffect(() => {
    const isFirst = first.current
    first.current = false
    if (skipFirst && isFirst) return undefined
    const el = ref.current
    if (!el || typeof el.animate !== 'function' || prefersReducedMotion()) return undefined
    const anim = el.animate(
      [
        { opacity: 0.12, transform: 'translate3d(0, 8px, 0)' },
        { opacity: 1, transform: 'translate3d(0, 0, 0)' },
      ],
      { duration: 340, easing: EASE_OUT },
    )
    return () => anim.cancel()
  }, [ref, key, skipFirst])
}

const REVEAL_SELECTOR = '[data-reveal], .section-head, .card-interactive, .card-hover, .reveal-item'

function sortVisual(elements) {
  return [...elements]
    .map((el) => ({ el, rect: el.getBoundingClientRect() }))
    .sort((a, b) => (Math.abs(a.rect.top - b.rect.top) > 12 ? a.rect.top - b.rect.top : a.rect.left - b.rect.left))
    .map((item) => item.el)
}

/**
 * Scroll reveal sekali jalan dengan stagger berbasis urutan visual (atas->bawah, kiri->kanan).
 * Elemen baru (termasuk data async) dipersiapkan sinkron di microtask MutationObserver sebelum paint
 * agar tidak sempat berkedip.
 */
export function useScrollReveal(rootRef, selector = REVEAL_SELECTOR) {
  useEffect(() => {
    const root = rootRef.current
    if (!root || typeof window === 'undefined' || !('IntersectionObserver' in window)) return undefined
    if (prefersReducedMotion()) return undefined

    const timers = new Set()
    const rafs = new Set()

    const revealBatch = (elements) => {
      const pending = elements.filter((el) => el.dataset.revealState === 'pending')
      if (!pending.length) return
      sortVisual(pending).forEach((el, idx) => {
        const delay = Math.min(idx * 65, 390)
        el.style.setProperty('--reveal-delay', `${delay}ms`)
        el.classList.add('is-visible')
        el.dataset.revealState = 'done'
        const t = window.setTimeout(() => {
          el.classList.remove('reveal', 'is-visible')
          el.style.removeProperty('--reveal-delay')
          timers.delete(t)
        }, 580 + delay)
        timers.add(t)
      })
    }

    const io = new window.IntersectionObserver(
      (entries) => {
        const visible = []
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return
          io.unobserve(entry.target)
          visible.push(entry.target)
        })
        if (visible.length) revealBatch(visible)
      },
      { rootMargin: '0px 0px -7% 0px', threshold: 0.08 },
    )

    const scan = () => {
      const immediate = []
      const vh = window.innerHeight || 800
      root.querySelectorAll(selector).forEach((el) => {
        if (el.dataset.revealState) return
        el.dataset.revealState = 'pending'
        el.classList.add('reveal')
        const rect = el.getBoundingClientRect()
        if (rect.top < vh * 0.94 && rect.bottom > 0) {
          immediate.push(el)
        } else {
          io.observe(el)
        }
      })
      if (immediate.length) {
        const id = window.requestAnimationFrame(() => {
          rafs.delete(id)
          revealBatch(immediate)
        })
        rafs.add(id)
      }
    }

    scan()
    const mo = new window.MutationObserver(() => scan())
    mo.observe(root, { childList: true, subtree: true })

    return () => {
      mo.disconnect()
      io.disconnect()
      rafs.forEach((id) => window.cancelAnimationFrame(id))
      timers.forEach((t) => window.clearTimeout(t))
      root.querySelectorAll('.reveal').forEach((el) => {
        el.classList.remove('reveal', 'is-visible')
        el.style.removeProperty('--reveal-delay')
        delete el.dataset.revealState
      })
    }
  }, [rootRef, selector])
}

/** Menjaga elemen tetap ter-mount selama animasi keluar berlangsung. */
export function usePresence(open, exitMs = 300) {
  const [mounted, setMounted] = useState(open)
  const [closing, setClosing] = useState(false)
  const timer = useRef(0)

  useEffect(() => {
    window.clearTimeout(timer.current)
    if (open) {
      setMounted(true)
      setClosing(false)
      return undefined
    }
    if (!mounted) return undefined
    if (prefersReducedMotion()) {
      setMounted(false)
      return undefined
    }
    setClosing(true)
    timer.current = window.setTimeout(() => {
      setMounted(false)
      setClosing(false)
    }, exitMs)
    return () => window.clearTimeout(timer.current)
  }, [open, exitMs, mounted])

  return { mounted, closing }
}

/** true ketika halaman sudah di-scroll melewati `threshold` px (listener pasif + rAF). */
export function useScrolled(threshold = 8) {
  const [scrolled, setScrolled] = useState(false)
  useEffect(() => {
    let raf = 0
    const update = () => {
      raf = 0
      setScrolled(window.scrollY > threshold)
    }
    const onScroll = () => {
      if (!raf) raf = window.requestAnimationFrame(update)
    }
    update()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => {
      window.removeEventListener('scroll', onScroll)
      if (raf) window.cancelAnimationFrame(raf)
    }
  }, [threshold])
  return scrolled
}
