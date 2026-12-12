import { useEffect, useLayoutEffect, useRef, useState } from 'react'

const LOGO = { x: 240, y: 206, w: 872, h: 329 }

function videoLogoRect(video) {
  const vr = video.getBoundingClientRect()
  const fw = video.videoWidth || 1280
  const fh = video.videoHeight || 720
  const scale = Math.max(vr.width / fw, vr.height / fh)
  const ox = (vr.width - fw * scale) / 2
  const oy = (vr.height - fh * scale) / 2
  return {
    left: vr.left + ox + LOGO.x * scale,
    top: vr.top + oy + LOGO.y * scale,
    width: LOGO.w * scale,
    height: LOGO.h * scale,
  }
}

function captureLogoSrc(video) {
  const canvas = document.createElement('canvas')
  canvas.width = LOGO.w
  canvas.height = LOGO.h
  const ctx = canvas.getContext('2d')
  if (!ctx) return '/media/rioo-logo.png'
  ctx.drawImage(
    video,
    LOGO.x,
    LOGO.y,
    LOGO.w,
    LOGO.h,
    0,
    0,
    LOGO.w,
    LOGO.h
  )
  const img = ctx.getImageData(0, 0, LOGO.w, LOGO.h)
  const d = img.data
  for (let i = 0; i < d.length; i += 4) {
    if (Math.max(d[i], d[i + 1], d[i + 2]) < 28) d[i + 3] = 0
  }
  ctx.putImageData(img, 0, 0)
  return canvas.toDataURL('image/png')
}

function placeMark(mark, rect) {
  mark.style.position = 'fixed'
  mark.style.left = `${rect.left}px`
  mark.style.top = `${rect.top}px`
  mark.style.width = `${rect.width}px`
  mark.style.height = `${rect.height}px`
  mark.style.objectFit = 'fill'
  mark.style.transform = 'none'
  mark.style.transformOrigin = 'top left'
  mark.style.transition = 'none'
}

export default function Preloader({ onDone }) {
  const videoRef = useRef(null)
  const markRef = useRef(null)
  const captureRef = useRef(null)
  const [phase, setPhase] = useState('play')
  const [markSrc, setMarkSrc] = useState('/media/rioo-logo.png')
  const reduced =
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches

  useEffect(() => {
    if (reduced) {
      onDone()
      return
    }

    const video = videoRef.current
    if (!video) return

    let settled = false
    const settle = () => {
      if (settled) return
      settled = true
      video.pause()
      try {
        captureRef.current = captureLogoSrc(video)
        setMarkSrc(captureRef.current)
      } catch {
        captureRef.current = null
      }
      setPhase('hold')
    }

    const freeze = () => {
      try {
        if (Number.isFinite(video.duration) && video.duration > 0) {
          const target = Math.max(0, video.duration - 0.001)
          if (Math.abs(video.currentTime - target) < 0.02) {
            settle()
            return
          }
          const onSeeked = () => {
            video.removeEventListener('seeked', onSeeked)
            settle()
          }
          video.addEventListener('seeked', onSeeked)
          video.currentTime = target
          setTimeout(settle, 120)
          return
        }
      } catch {}
      settle()
    }

    video.addEventListener('ended', freeze)
    video.play().catch(freeze)

    return () => video.removeEventListener('ended', freeze)
  }, [onDone, reduced])

  useLayoutEffect(() => {
    if (phase !== 'hold') return
    const video = videoRef.current
    const mark = markRef.current
    if (!video || !mark) return

    placeMark(mark, videoLogoRect(video))

    const t = setTimeout(() => setPhase('fly'), 280)
    return () => clearTimeout(t)
  }, [phase, markSrc])

  useLayoutEffect(() => {
    if (phase !== 'fly') return
    const mark = markRef.current
    const video = videoRef.current
    if (!mark) return

    const from = video ? videoLogoRect(video) : mark.getBoundingClientRect()
    const target = document.querySelector('.header .logo')
    const to = target
      ? target.getBoundingClientRect()
      : { left: 24, top: 22, width: 52, height: 20 }

    placeMark(mark, to)

    const sx = from.width / Math.max(to.width, 1)
    const sy = from.height / Math.max(to.height, 1)
    const dx = from.left - to.left
    const dy = from.top - to.top
    mark.style.transform = `translate(${dx}px, ${dy}px) scale(${sx}, ${sy})`

    let finished = false
    const finish = () => {
      if (finished) return
      finished = true
      onDone()
    }

    const onEnd = (e) => {
      if (e.propertyName !== 'transform') return
      finish()
    }

    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        mark.style.transition =
          'transform 1s cubic-bezier(0.22, 1, 0.36, 1)'
        mark.style.transform = 'translate(0, 0) scale(1)'
      })
    })

    mark.addEventListener('transitionend', onEnd)
    const fallback = setTimeout(finish, 1150)

    return () => {
      mark.removeEventListener('transitionend', onEnd)
      clearTimeout(fallback)
    }
  }, [phase, onDone])

  if (reduced) return null

  return (
    <div className={`preloader ${phase}`} aria-hidden="true">
      <video
        ref={videoRef}
        className="intro"
        src="/media/riov-1.mp4"
        muted
        playsInline
        preload="auto"
      />
      {(phase === 'hold' || phase === 'fly') && (
        <img
          ref={markRef}
          className="fly-mark"
          src={markSrc}
          alt=""
          draggable={false}
        />
      )}
    </div>
  )
}
