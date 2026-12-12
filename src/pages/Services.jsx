import { useEffect, useRef, useState } from 'react'
import Header from '../components/Header'
import FooterBar from '../components/FooterBar'
import { impact, services } from '../data/site'
import '../styles/pages.css'

export default function Services() {
  const [ready, setReady] = useState([])
  const root = useRef(null)

  useEffect(() => {
    const els = root.current?.querySelectorAll('[data-i]') || []
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return
          const i = Number(entry.target.getAttribute('data-i'))
          setReady((prev) => (prev.includes(i) ? prev : [...prev, i]))
          io.unobserve(entry.target)
        })
      },
      { threshold: 0.25 }
    )
    els.forEach((el) => io.observe(el))
    return () => io.disconnect()
  }, [])

  return (
    <div className="page">
      <Header ready />
      <main className="simple" ref={root}>
        <h1>Seven ways we help brands find their own unique</h1>
        <div className="list">
          {services.map((s, i) => (
            <div
              key={s.name}
              className="row"
              data-i={i}
              style={{
                opacity: ready.includes(i) ? 1 : 0,
                transform: ready.includes(i) ? 'none' : 'translateY(16px)',
                transition: 'opacity 0.6s ease, transform 0.6s ease',
              }}
            >
              <strong>{s.name}</strong>
              <div className="shot" aria-hidden="true" />
              <p>{s.copy}</p>
            </div>
          ))}
        </div>

        <h1 style={{ marginTop: '4rem', fontSize: 'clamp(1.6rem, 3.5vw, 2.4rem)' }}>
          Impact our services have delivered
        </h1>
        <div className="stats">
          {impact.map((item) => (
            <article key={item.label} className="stat">
              <b>{item.value}</b>
              <div>
                <span>{item.label}</span>
                <br />
                <small>{item.note}</small>
              </div>
            </article>
          ))}
        </div>
      </main>
      <FooterBar />
    </div>
  )
}
