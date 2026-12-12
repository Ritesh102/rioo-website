import { useEffect, useRef, useState } from 'react'

export default function ReelRow({ items = [] }) {
  const trackRef = useRef(null)
  const [hover, setHover] = useState(false)
  const drag = useRef({ active: false, startX: 0, startScroll: 0, moved: false })

  useEffect(() => {
    const track = trackRef.current
    if (!track) return

    const updateFade = () => {
      const cards = [...track.querySelectorAll('.phone')]
      const left = track.scrollLeft
      const right = left + track.clientWidth
      cards.forEach((card) => {
        const cLeft = card.offsetLeft
        const cRight = cLeft + card.offsetWidth
        const visible = Math.max(0, Math.min(cRight, right) - Math.max(cLeft, left))
        const ratio = visible / card.offsetWidth
        card.style.opacity = String(0.45 + ratio * 0.55)
      })
    }

    updateFade()
    track.addEventListener('scroll', updateFade, { passive: true })
    window.addEventListener('resize', updateFade)
    return () => {
      track.removeEventListener('scroll', updateFade)
      window.removeEventListener('resize', updateFade)
    }
  }, [items])

  const step = (dir) => {
    const track = trackRef.current
    if (!track) return
    const card = track.querySelector('.phone')
    const amount = card ? card.offsetWidth + 12 : track.clientWidth * 0.35
    track.scrollBy({ left: dir * amount, behavior: 'smooth' })
  }

  const onPointerDown = (e) => {
    const track = trackRef.current
    if (!track) return
    drag.current = {
      active: true,
      startX: e.clientX,
      startScroll: track.scrollLeft,
      moved: false,
    }
    track.setPointerCapture?.(e.pointerId)
  }

  const onPointerMove = (e) => {
    if (!drag.current.active) return
    const track = trackRef.current
    if (!track) return
    const dx = e.clientX - drag.current.startX
    if (Math.abs(dx) > 4) drag.current.moved = true
    track.scrollLeft = drag.current.startScroll - dx
  }

  const onPointerUp = (e) => {
    if (!drag.current.active) return
    const track = trackRef.current
    drag.current.active = false
    if (!track) return
    const card = track.querySelector('.phone')
    if (!card) return
    const gap = 12
    const w = card.offsetWidth + gap
    const index = Math.round(track.scrollLeft / w)
    track.scrollTo({ left: index * w, behavior: 'smooth' })
    if (drag.current.moved) e.preventDefault()
  }

  return (
    <div
      className={`reel-row ${hover ? 'hover' : ''}`}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
    >
      <div
        className="reel-track"
        ref={trackRef}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
      >
        {items.map((src, i) => (
          <div key={`${src}-${i}`} className="phone">
            {src ? <img src={src.split('?')[0]} alt="" /> : null}
          </div>
        ))}
      </div>
      <div className="reel-arrows">
        <button type="button" aria-label="Previous" onClick={() => step(-1)}>
          ‹
        </button>
        <button type="button" aria-label="Next" onClick={() => step(1)}>
          ›
        </button>
      </div>
    </div>
  )
}
