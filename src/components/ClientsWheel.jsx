import { useCallback, useEffect, useRef, useState } from 'react'

function wrapIndex(index, length) {
  return ((index % length) + length) % length
}

function shortestOffset(index, rotation, length) {
  let offset = index - rotation
  while (offset > length / 2) offset -= length
  while (offset < -length / 2) offset += length
  return offset
}

export default function ClientsWheel({
  items,
  initialIndex = 0,
  onActiveChange,
  radius = 230,
  spacing = 14,
  visibleItems = 7,
  apexInset = 42,
  scrollSpeed = 0.008,
  dragSpeed = 0.02,
  snap = true,
  momentum = true,
  appear = true,
  edgeFade = false,
  edgeFadeSize = 14,
}) {
  const count = items.length
  const start = wrapIndex(initialIndex, count)
  const [rotation, setRotation] = useState(start)
  const [selectedIndex, setSelectedIndex] = useState(start)
  const [ready, setReady] = useState(!appear)

  const stageRef = useRef(null)
  const rotationRef = useRef(start)
  const selectedRef = useRef(start)
  const velocityRef = useRef(0)
  const draggingRef = useRef(false)
  const dragOriginRef = useRef({ y: 0, rotation: start })
  const previousDragRotationRef = useRef(start)
  const frameRef = useRef(null)
  const reduceMotion =
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches

  const commitRotation = useCallback(
    (nextRotation) => {
      rotationRef.current = nextRotation
      setRotation(nextRotation)
      const nextIndex = wrapIndex(Math.round(nextRotation), count)
      if (nextIndex !== selectedRef.current) {
        selectedRef.current = nextIndex
        setSelectedIndex(nextIndex)
        onActiveChange?.(items[nextIndex], nextIndex)
      }
    },
    [count, items, onActiveChange]
  )

  const runAnimation = useCallback(() => {
    if (frameRef.current !== null) return

    const tick = () => {
      let keep = false

      if (!draggingRef.current && Math.abs(velocityRef.current) > 0.0008) {
        commitRotation(rotationRef.current + velocityRef.current)
        velocityRef.current *=
          momentum && !reduceMotion ? (snap ? 0.9 : 0.94) : 0.8
        keep = true
      } else if (!draggingRef.current && snap) {
        velocityRef.current = 0
        const target = Math.round(rotationRef.current)
        const delta = target - rotationRef.current
        if (Math.abs(delta) > 0.001 && !reduceMotion) {
          commitRotation(rotationRef.current + delta * 0.22)
          keep = true
        } else {
          commitRotation(target)
        }
      } else if (!draggingRef.current) {
        velocityRef.current = 0
      }

      if (keep) frameRef.current = requestAnimationFrame(tick)
      else frameRef.current = null
    }

    frameRef.current = requestAnimationFrame(tick)
  }, [commitRotation, momentum, reduceMotion, snap])

  useEffect(() => {
    if (!appear || reduceMotion) {
      setReady(true)
      return
    }
    const t = requestAnimationFrame(() => setReady(true))
    return () => cancelAnimationFrame(t)
  }, [appear, reduceMotion])

  useEffect(
    () => () => {
      if (frameRef.current !== null) cancelAnimationFrame(frameRef.current)
    },
    []
  )

  useEffect(() => {
    const stage = stageRef.current
    if (!stage) return

    const handleWheel = (event) => {
      if (event.ctrlKey || event.metaKey) return
      event.preventDefault()
      const delta = event.deltaY * scrollSpeed
      commitRotation(rotationRef.current + delta)
      velocityRef.current = delta * 0.2
      runAnimation()
    }

    stage.addEventListener('wheel', handleWheel, { passive: false })
    return () => stage.removeEventListener('wheel', handleWheel)
  }, [commitRotation, runAnimation, scrollSpeed])

  const moveToIndex = (index) => {
    const current = wrapIndex(Math.round(rotationRef.current), count)
    let delta = index - current
    if (delta > count / 2) delta -= count
    if (delta < -count / 2) delta += count
    velocityRef.current = 0
    commitRotation(rotationRef.current + delta)
    runAnimation()
  }

  const onPointerDown = (event) => {
    if (!event.isPrimary || event.button !== 0) return
    draggingRef.current = true
    velocityRef.current = 0
    dragOriginRef.current = { y: event.clientY, rotation: rotationRef.current }
    previousDragRotationRef.current = rotationRef.current
    event.currentTarget.setPointerCapture(event.pointerId)
  }

  const onPointerMove = (event) => {
    if (!draggingRef.current) return
    const distance = event.clientY - dragOriginRef.current.y
    const nextRotation = dragOriginRef.current.rotation - distance * dragSpeed
    velocityRef.current = nextRotation - previousDragRotationRef.current
    previousDragRotationRef.current = nextRotation
    commitRotation(nextRotation)
  }

  const onPointerEnd = (event) => {
    if (!draggingRef.current) return
    draggingRef.current = false
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId)
    }
    runAnimation()
  }

  const mask = edgeFade
    ? `linear-gradient(to bottom, transparent 0%, black ${edgeFadeSize}%, black ${100 - edgeFadeSize}%, transparent 100%)`
    : undefined

  return (
    <div
      ref={stageRef}
      className={`clients-wheel ${ready ? 'ready' : ''}`}
      style={{ '--apex-inset': `${apexInset}%` }}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerEnd}
      onPointerCancel={onPointerEnd}
      role="listbox"
      aria-label="Clients"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'ArrowDown' || e.key === 'ArrowRight') {
          e.preventDefault()
          moveToIndex(wrapIndex(selectedIndex + 1, count))
        }
        if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') {
          e.preventDefault()
          moveToIndex(wrapIndex(selectedIndex - 1, count))
        }
      }}
    >
      <div className="clients-wheel-stage" style={{ WebkitMaskImage: mask, maskImage: mask }}>
        {items.map((item, index) => {
          const offset = shortestOffset(index, rotation, count)
          if (Math.abs(offset) > visibleItems + 1) return null

          const angle = offset * spacing
          const radians = (angle * Math.PI) / 180
          const x = Math.max(-radius * (1 - Math.cos(radians)), -140)
          const y = radius * Math.sin(radians)
          const distance = Math.min(Math.abs(offset) / visibleItems, 1)
          const opacity = Math.cos((distance * Math.PI) / 2)
          const selected = Math.abs(offset) < 0.5

          return (
            <button
              key={item.name}
              type="button"
              role="option"
              aria-selected={selected}
              className={`clients-wheel-item ${selected ? 'on' : ''}`}
              style={{
                transform: `translate3d(${x}px, calc(-50% + ${y}px), 0) rotate(${angle}deg)`,
                opacity,
              }}
              onClick={() => moveToIndex(index)}
            >
              {item.name}
            </button>
          )
        })}
      </div>
    </div>
  )
}
