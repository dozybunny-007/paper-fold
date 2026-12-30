import { useLayoutEffect, useRef, useState } from 'react'
import { duration, paintBrand, textureFor } from './paperMesh'
let shown = false
const key = 'paperfold:folding:v3'
export function quietMode() {
  const device = navigator as Navigator & { deviceMemory?: number }
  return (
    matchMedia('(prefers-reduced-motion: reduce)').matches ||
    (device.deviceMemory ?? 8) <= 2 ||
    (navigator.hardwareConcurrency || 8) <= 2
  )
}
export function shouldIntroduce() {
  if (shown || quietMode()) return false
  try {
    return !sessionStorage.getItem(key)
  } catch {
    return true
  }
}
export function PaperBrand({
  intro,
  close,
  replay,
}: {
  intro: boolean
  close: () => void
  replay: () => void
}) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const grain = useRef<CanvasPattern | null>(null)
  const slot = useRef<HTMLButtonElement>(null)
  const [failed, setFailed] = useState(false)
  useLayoutEffect(() => {
    const el = canvas.current,
      anchor = slot.current!
    const ctx = el?.getContext('2d')
    if (!ctx || !el) {
      setFailed(true)
      if (intro) close()
      return
    }
    if (intro) {
      shown = true
      try {
        sessionStorage.setItem(key, '1')
      } catch {
        /* private mode */
      }
    }
    const texture = (grain.current ??= textureFor(ctx)),
      mq = matchMedia('(prefers-reduced-motion: reduce)')
    let frame = 0,
      start = -1,
      last = -1,
      now = 0,
      compact = false
    let box = anchor.getBoundingClientRect()
    function measure() {
      box = anchor.getBoundingClientRect()
      compact = innerWidth < 680
      const b = Math.min(innerWidth * 0.96, innerHeight * 2.45, 1560),
        w = intro ? b : box.width
      const h = w * (compact ? 0.52 : 0.295)
      // Bound fill cost on high-DPI screens. Retain the same bitmap when docking.
      const pixels = Math.min(1760, Math.ceil(b * Math.min(devicePixelRatio, 1.65) * 1.15))
      const rows = Math.ceil(pixels * (compact ? 0.52 : 0.295))
      if (el!.width !== pixels || el!.height !== rows) {
        el!.width = pixels
        el!.height = rows
        last = -1
      } else if (last < 0 && !intro && el!.dataset.finished === 'true') {
        last = duration
      }
      el!.style.width = w + 'px'
      el!.style.height = h + 'px'
      render(now)
    }
    function render(ms: number) {
      const progress = intro ? Math.max(0, Math.min(1, (ms - 3750) / 1050)) : 1
      const q = progress * progress * (3 - 2 * progress)
      const w = parseFloat(el!.style.width)
      const x = innerWidth / 2 - box.x - box.width / 2,
        y = innerHeight / 2 - box.y - box.height / 2
      el!.style.transform =
        'translate(' + x * (1 - q) + 'px,' + y * (1 - q) + 'px) scale(' + (1 + (box.width / w - 1) * q) + ')'
      if (last < 0 || (intro && last < 3400 && ms !== last && !(last >= 970 && ms < 1140))) {
        paintBrand(ctx!, intro ? ms : duration, texture, compact)
        if (last < 0 || ms >= 3400) el!.dataset.finished = String(!intro || ms >= 3400)
        last = ms
      }
    }
    function tick(stamp: number) {
      if (start < 0) start = stamp
      now = stamp - start
      render(now)
      if (now >= duration) {
        close()
        return
      }
      frame = requestAnimationFrame(tick)
    }
    function skip() {
      if (intro) close()
    }
    function keydown(e: KeyboardEvent) {
      if (e.key === 'Escape' || e.key === 'Tab') skip()
    }
    const observer = new ResizeObserver(measure)
    observer.observe(anchor)
    measure()
    if (intro) {
      frame = requestAnimationFrame(tick)
      window.addEventListener('keydown', keydown)
      window.addEventListener('scroll', skip, { once: true })
      mq.addEventListener('change', skip)
    }
    window.addEventListener('resize', measure)
    return () => {
      cancelAnimationFrame(frame)
      observer.disconnect()
      window.removeEventListener('keydown', keydown)
      window.removeEventListener('resize', measure)
      window.removeEventListener('scroll', skip)
      mq.removeEventListener('change', skip)
    }
  }, [intro, close])
  return (
    <button
      ref={slot}
      className="pf-brand"
      aria-label={intro ? '跳过开场' : quietMode() ? 'PaperFold，浏览作品库' : 'PaperFold，重播开场'}
      onClick={intro ? close : replay}
    >
      {failed ? <img alt="PaperFold" src="./paper/brand.svg" /> : <canvas ref={canvas} aria-hidden="true" />}
    </button>
  )
}
