import { useEffect, useLayoutEffect, useRef, useState } from "react"

export const prefersReducedMotion = () =>
  typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches

/** Calls fn every `ms` while the tab is visible, and once more when the tab comes back. */
export function usePolling(fn, ms, enabled = true) {
  const saved = useRef(fn)
  saved.current = fn
  useEffect(() => {
    if (!enabled) return
    let timer
    const tick = () => { if (document.visibilityState === "visible") saved.current() }
    const start = () => { clearInterval(timer); timer = setInterval(tick, ms) }
    const onVisible = () => { if (document.visibilityState === "visible") { saved.current(); start() } }
    start()
    document.addEventListener("visibilitychange", onVisible)
    return () => { clearInterval(timer); document.removeEventListener("visibilitychange", onVisible) }
  }, [ms, enabled])
}

/** Animates a number from its previous value to the new one. */
export function useCountUp(value, duration = 900) {
  const [shown, setShown] = useState(prefersReducedMotion() ? value : 0)
  const from = useRef(prefersReducedMotion() ? value : 0)
  const current = useRef(from.current)
  useEffect(() => {
    if (value == null || Number.isNaN(value)) return
    if (prefersReducedMotion()) { setShown(value); from.current = value; return }
    const start = performance.now()
    const begin = from.current
    let frame
    const step = (now) => {
      const t = Math.min(1, (now - start) / duration)
      const eased = 1 - Math.pow(1 - t, 3)
      current.current = begin + (value - begin) * eased
      setShown(current.current)
      if (t < 1) frame = requestAnimationFrame(step)
      else from.current = value
    }
    frame = requestAnimationFrame(step)
    return () => { cancelAnimationFrame(frame); from.current = current.current }
  }, [value, duration])
  return shown
}

/**
 * FLIP layout animation: children of `containerRef` marked with data-flip-id glide from
 * where they were to where they are after each render (e.g. a strip moving between bays).
 */
export function useFlip(containerRef) {
  const rects = useRef(new Map())
  useLayoutEffect(() => {
    const root = containerRef.current
    if (!root) return
    const reduce = prefersReducedMotion()
    const next = new Map()
    const els = root.querySelectorAll("[data-flip-id]")
    els.forEach((el) => {
      el.getAnimations?.().forEach((a) => { if (a.id === "flip") a.cancel() })
      next.set(el.dataset.flipId, el.getBoundingClientRect())
    })
    if (!reduce) {
      els.forEach((el) => {
        const before = rects.current.get(el.dataset.flipId)
        const after = next.get(el.dataset.flipId)
        if (!before) return
        const dx = before.left - after.left
        const dy = before.top - after.top
        if (Math.abs(dx) < 1 && Math.abs(dy) < 1) return
        const anim = el.animate(
          [{ transform: `translate(${dx}px, ${dy}px)` }, { transform: "translate(0, 0)" }],
          { duration: 420, easing: "cubic-bezier(0.2, 0.8, 0.2, 1)" }
        )
        anim.id = "flip"
      })
    }
    rects.current = next
  })
}

/** "just now", "12s ago", "4 min ago" - re-renders itself every few seconds. */
export function useRelativeTime(date) {
  const [, force] = useState(0)
  useEffect(() => {
    const t = setInterval(() => force((n) => n + 1), 5000)
    return () => clearInterval(t)
  }, [])
  return relativeTime(date)
}

export function relativeTime(date) {
  if (!date) return ""
  const seconds = Math.round((Date.now() - new Date(date).getTime()) / 1000)
  if (seconds < 10) return "just now"
  if (seconds < 60) return `${seconds}s ago`
  const minutes = Math.round(seconds / 60)
  if (minutes < 60) return `${minutes} min ago`
  const hours = Math.round(minutes / 60)
  if (hours < 24) return `${hours} h ago`
  const days = Math.round(hours / 24)
  return days === 1 ? "yesterday" : `${days} days ago`
}
