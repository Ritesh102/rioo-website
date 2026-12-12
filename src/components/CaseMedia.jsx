import { useEffect, useRef } from 'react'

export default function CaseMedia({
  className = '',
  image,
  video,
  alt = '',
  reveal = true,
}) {
  const ref = useRef(null)
  const videoRef = useRef(null)

  useEffect(() => {
    const el = ref.current
    if (!el) return
    const motionOff = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (motionOff || !reveal) {
      el.classList.add('revealed')
      return
    }

    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          el.classList.add('revealed')
          io.unobserve(el)
        }
      },
      { threshold: 0.2 }
    )
    io.observe(el)
    return () => io.disconnect()
  }, [reveal, image, video])

  useEffect(() => {
    const vid = videoRef.current
    const el = ref.current
    if (!vid || !el) return

    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) vid.play().catch(() => {})
        else {
          vid.pause()
        }
      },
      { threshold: 0.35 }
    )
    io.observe(el)
    return () => io.disconnect()
  }, [video])

  return (
    <div ref={ref} className={`case-media ${className}`}>
      {video ? (
        <video ref={videoRef} src={video} muted loop playsInline preload="metadata" poster={image || undefined} />
      ) : null}
      {image && !video ? <img src={image} alt={alt} /> : null}
      {image && video ? <img className="poster" src={image} alt="" /> : null}
    </div>
  )
}
