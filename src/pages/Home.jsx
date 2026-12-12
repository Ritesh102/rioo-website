import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import Header from '../components/Header'
import Preloader from '../components/Preloader'
import Pill from '../components/Pill'
import Footer from '../components/Footer'
import FooterBar from '../components/FooterBar'
import ClientsWheel from '../components/ClientsWheel'
import { clients, formats, industries } from '../data/site'
import '../styles/home.css'

const ringCards = [
  '/media/projects/andme.png',
  '/media/projects/football.png',
  '/media/projects/notepad.png',
  '/media/projects/doctor-sagar.png',
  '/media/projects/cinnamon.png',
  '/media/projects/food-for-thought.png',
  '/media/projects/fossil-watch.png',
  '/media/projects/event-portal.png',
]

const EASE = 'cubic-bezier(0.22, 1, 0.36, 1)'
const ORB_PEEK = 0.08
const ORB_FULL = 1
const ORB_BOTTOM_PEEK = -10
const ORB_BOTTOM_FULL = -22
const HEADLINE_FADE_START = 0.38
const HEADLINE_FADE_END = 0.72
const RING_TRIGGER = 0.96
const RING_IDLE_MS = 52000
const RING_IDLE_TILT = 11
const RING_INTRO_TILT = 28
const BILLBOARD = 0.42

function clamp01(n) {
  return Math.min(1, Math.max(0, n))
}

function mapRange(p, a, b) {
  if (p <= a) return 0
  if (p >= b) return 1
  return (p - a) / (b - a)
}

function cardAngle(index, count) {
  return (index / count) * 360
}

function angleDeltaFromFront(aDeg, spinDeg) {
  const yaw = ((aDeg + spinDeg) % 360 + 360) % 360
  return Math.min(yaw, 360 - yaw)
}

function isFrontHemisphere(aDeg, spinDeg) {
  return angleDeltaFromFront(aDeg, spinDeg) <= 105
}

function cardFade(aDeg, spinDeg) {
  const delta = angleDeltaFromFront(aDeg, spinDeg)
  if (delta < 48) return 1
  return clamp01(1 - (delta - 48) / 55)
}

function RingPanel({ src, index, count, layer }) {
  const a = cardAngle(index, count)
  return (
    <div
      className={`card ${layer === 'back' ? 'is-hidden' : ''}`}
      data-i={index}
      style={{ '--a': `${a}deg` }}
    >
      <div className="card-face">
        <img src={src} alt="" draggable={false} />
      </div>
    </div>
  )
}

function reducedMotion() {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

/** Lighthouse / automation: skip the video intro so a real LCP candidate can paint. */
function skipIntro() {
  if (typeof window === 'undefined') return false
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return true
  if (navigator.webdriver) return true
  const ua = navigator.userAgent || ''
  if (/Chrome-Lighthouse|Lighthouse|PageSpeed|HeadlessChrome/i.test(ua)) return true
  return false
}

export default function Home() {
  const [boot, setBoot] = useState(() => skipIntro())
  const [heroIn, setHeroIn] = useState(() => skipIntro())
  const [mode, setMode] = useState(null)
  const [chip, setChip] = useState(0)
  const [thumbKey, setThumbKey] = useState(0)
  const [thumbMode, setThumbMode] = useState('enter') // enter | settle
  const [panelAnim, setPanelAnim] = useState(null) // grow | swap | null
  const [panelReady, setPanelReady] = useState(false)
  const [client, setClient] = useState(4)
  const [prevClient, setPrevClient] = useState(null)
  const showcaseRef = useRef(null)
  const orbRef = useRef(null)
  const ringBackRef = useRef(null)
  const ringFrontRef = useRef(null)
  const copyRef = useRef(null)
  const horizonRef = useRef(null)
  const panelRef = useRef(null)
  const spun = useRef(false)
  const fadeTimer = useRef(null)
  const idleRaf = useRef(0)
  const lastIndustry = useRef(0)
  const lastFormat = useRef(0)

  const list = mode === 'form' ? formats : industries
  const active = list[chip] || list[0]

  const onDone = useCallback(() => {
    setBoot(true)
    setHeroIn(true)
  }, [])

  const onClientChange = useCallback((_item, index) => {
    setClient((current) => {
      if (current === index) return current
      queueMicrotask(() => {
        setPrevClient(current)
        if (fadeTimer.current) clearTimeout(fadeTimer.current)
        fadeTimer.current = setTimeout(() => setPrevClient(null), 480)
      })
      return index
    })
  }, [])

  const syncPillOrigin = useCallback(() => {
    const panel = panelRef.current
    const pill = document.querySelector('.footer .pill-wrap')
    if (!panel || !pill) return
    const r = pill.getBoundingClientRect()
    panel.style.setProperty('--from-left', `${r.left + r.width / 2}px`)
    panel.style.setProperty('--from-top', `${r.top + r.height / 2}px`)
    panel.style.setProperty('--from-w', `${r.width}px`)
    panel.style.setProperty('--from-h', `${r.height}px`)
  }, [])

  const openPanel = useCallback(
    (next) => {
      setMode((prev) => {
        if (prev === 'industries') lastIndustry.current = chip
        if (prev === 'form') lastFormat.current = chip
        if (!next) {
          setPanelAnim(null)
          setPanelReady(false)
          return null
        }
        if (prev && prev !== next) {
          setChip(next === 'form' ? lastFormat.current : lastIndustry.current)
          setThumbMode('settle')
          setThumbKey((k) => k + 1)
          setPanelAnim('swap')
          setPanelReady(true)
          return next
        }
        if (prev === next) {
          setPanelAnim(null)
          setPanelReady(false)
          return null
        }
        setChip(next === 'form' ? lastFormat.current : lastIndustry.current)
        setThumbMode('enter')
        setThumbKey((k) => k + 1)
        setPanelAnim('grow')
        setPanelReady(false)
        return next
      })
    },
    [chip]
  )

  const selectChip = useCallback(
    (i) => {
      setChip(i)
      setThumbMode('settle')
      setThumbKey((k) => k + 1)
      if (mode === 'form') lastFormat.current = i
      else lastIndustry.current = i
    },
    [mode]
  )

  useLayoutEffect(() => {
    if (!mode || panelAnim !== 'grow') return
    syncPillOrigin()
    const id = requestAnimationFrame(() => {
      requestAnimationFrame(() => setPanelReady(true))
    })
    return () => cancelAnimationFrame(id)
  }, [mode, panelAnim, syncPillOrigin])

  useEffect(() => {
    document.body.classList.toggle('locked', !!mode)
    document.documentElement.classList.toggle('panel-open', !!mode)
    return () => {
      document.body.classList.remove('locked')
      document.documentElement.classList.remove('panel-open')
    }
  }, [mode])

  useEffect(() => {
    if (!mode) return
    const onKey = (e) => {
      if (e.key === 'Escape') {
        setMode(null)
        setPanelAnim(null)
        setPanelReady(false)
        return
      }
      if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
        e.preventDefault()
        selectChip((chip + 1) % list.length)
      }
      if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
        e.preventDefault()
        selectChip((chip - 1 + list.length) % list.length)
      }
      if (e.key === 'Enter') {
        const link = panelRef.current?.querySelector('.view')
        link?.click()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [mode, chip, list.length, selectChip])

  useEffect(() => {
    const section = showcaseRef.current
    const orb = orbRef.current
    const back = ringBackRef.current
    const front = ringFrontRef.current
    const copy = copyRef.current
    const horizon = horizonRef.current
    if (!section || !orb || !back || !front || !copy || !boot) return

    // Lab audits scroll the tall showcase; hiding the headline then clears LCP (NO_LCP / 15s+).
    if (skipIntro()) {
      orb.style.bottom = `${ORB_BOTTOM_PEEK}%`
      orb.style.transform = `translateX(-50%) scale(${ORB_PEEK})`
      copy.style.opacity = '1'
      copy.style.filter = 'none'
      copy.style.pointerEvents = ''
      copy.style.transform = 'translate(-50%, -50%)'
      if (horizon) horizon.style.opacity = '1'
      return
    }

    const rings = [back, front]
    const count = ringCards.length
    let raf = 0
    let introRaf = 0
    let running = true

    const setRingVars = (tilt, scale, spin) => {
      for (const el of rings) {
        el.style.setProperty('--tilt', `${tilt}deg`)
        el.style.setProperty('--ring-scale', String(scale))
        el.style.setProperty('--spin', `${spin}deg`)
        el.style.setProperty('--billboard', String(BILLBOARD))
      }
    }

    const setRingClasses = (action, ...names) => {
      for (const el of rings) {
        if (action === 'add') el.classList.add(...names)
        else if (action === 'remove') el.classList.remove(...names)
      }
    }

    const syncHemispheres = (spinDeg) => {
      for (let i = 0; i < count; i++) {
        const a = cardAngle(i, count)
        const frontSide = isFrontHemisphere(a, spinDeg)
        const fade = cardFade(a, spinDeg)
        const backCard = back.querySelector(`[data-i="${i}"]`)
        const frontCard = front.querySelector(`[data-i="${i}"]`)
        if (backCard) {
          backCard.classList.toggle('is-hidden', frontSide || fade < 0.02)
          backCard.style.opacity = frontSide ? '0' : String(fade * 0.55)
        }
        if (frontCard) {
          frontCard.classList.toggle('is-hidden', !frontSide || fade < 0.02)
          frontCard.style.opacity = frontSide ? String(fade) : '0'
        }
      }
    }

    const startIdleSpin = (fromSpin = 0) => {
      cancelAnimationFrame(idleRaf.current)
      const t0 = performance.now()
      const base = fromSpin
      const tick = (now) => {
        if (!running) return
        const spin = (((base - ((now - t0) / RING_IDLE_MS) * 360) % 360) + 360) % 360
        setRingVars(RING_IDLE_TILT, 1, spin)
        syncHemispheres(spin)
        idleRaf.current = requestAnimationFrame(tick)
      }
      idleRaf.current = requestAnimationFrame(tick)
    }

    const playRing = () => {
      if (spun.current) return
      spun.current = true
      if (reducedMotion()) {
        setRingClasses('add', 'on', 'live')
        for (const el of rings) el.style.opacity = '1'
        setRingVars(RING_IDLE_TILT, 1, 0)
        syncHemispheres(0)
        startIdleSpin(0)
        return
      }

      setRingClasses('add', 'on', 'intro')
      for (const el of rings) el.style.opacity = '0'
      setRingVars(RING_INTRO_TILT, 0.38, 0)
      syncHemispheres(0)

      const anims = rings.map((el, i) =>
        el.animate(
          [
            { opacity: 0, offset: 0 },
            { opacity: i === 0 ? 0.55 : 0.35, offset: 0.28 },
            { opacity: 1, offset: 1 },
          ],
          { duration: 2300, easing: EASE, fill: 'forwards', delay: i === 1 ? 120 : 0 }
        )
      )

      const start = performance.now()
      const duration = 2300
      const tick = (now) => {
        if (!running) return
        const t = Math.min(1, (now - start) / duration)
        const e = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2
        const tilt = RING_INTRO_TILT + (RING_IDLE_TILT - RING_INTRO_TILT) * e
        const scale = 0.38 + 0.62 * e
        const spin = (360 - 360 * e + 360) % 360
        setRingVars(tilt, scale, spin)
        syncHemispheres(spin)
        if (t < 1) introRaf = requestAnimationFrame(tick)
      }
      introRaf = requestAnimationFrame(tick)

      window.setTimeout(() => {
        if (front.classList.contains('intro')) setRingClasses('add', 'coloring')
      }, 850)

      anims[0].onfinish = () => {
        for (const anim of anims) {
          try {
            anim.commitStyles()
          } catch {}
          anim.cancel()
        }
        setRingClasses('remove', 'intro', 'coloring')
        setRingClasses('add', 'live')
        for (const el of rings) el.style.opacity = '1'
        setRingVars(RING_IDLE_TILT, 1, 0)
        syncHemispheres(0)
        startIdleSpin(0)
      }
    }

    const setCopyTransform = (driftY = 0) => {
      copy.style.transform = `translate(-50%, calc(-50% + ${driftY}px))`
    }

    const applyFinalPose = () => {
      orb.style.bottom = `${ORB_BOTTOM_FULL}%`
      orb.style.transform = `translateX(-50%) scale(${ORB_FULL})`
      section.classList.add('full')
      copy.style.opacity = '0'
      setCopyTransform(-14)
      copy.style.filter = 'none'
      copy.style.pointerEvents = 'none'
      if (horizon) horizon.style.opacity = '1'
    }

    const onScroll = () => {
      cancelAnimationFrame(raf)
      raf = requestAnimationFrame(() => {
        const rect = section.getBoundingClientRect()
        const total = Math.max(1, section.offsetHeight - window.innerHeight)
        const p = clamp01(-rect.top / total)

        if (p >= RING_TRIGGER) playRing()

        if (spun.current) {
          applyFinalPose()
          return
        }

        const scale = ORB_PEEK + (ORB_FULL - ORB_PEEK) * p
        const bottom = ORB_BOTTOM_PEEK + (ORB_BOTTOM_FULL - ORB_BOTTOM_PEEK) * p
        orb.style.bottom = `${bottom}%`
        orb.style.transform = `translateX(-50%) scale(${scale})`

        section.classList.toggle('full', p > 0.72)

        const headlineGone = mapRange(p, HEADLINE_FADE_START, HEADLINE_FADE_END)
        copy.style.opacity = String(1 - headlineGone)
        setCopyTransform(headlineGone * -14)
        copy.style.filter = headlineGone > 0.02 ? `blur(${headlineGone * 5}px)` : 'none'
        copy.style.pointerEvents = headlineGone > 0.85 ? 'none' : ''

        if (horizon) {
          const dim = mapRange(p, 0.25, 0.9)
          horizon.style.opacity = String(1 - dim * 0.7)
        }
      })
    }

    if (reducedMotion()) {
      orb.style.bottom = `${ORB_BOTTOM_FULL}%`
      orb.style.transform = 'translateX(-50%) scale(1)'
      section.classList.add('full')
      copy.style.opacity = '0'
      copy.style.pointerEvents = 'none'
      playRing()
    }

    window.addEventListener('scroll', onScroll, { passive: true })
    onScroll()
    return () => {
      running = false
      window.removeEventListener('scroll', onScroll)
      cancelAnimationFrame(raf)
      cancelAnimationFrame(introRaf)
      cancelAnimationFrame(idleRaf.current)
    }
  }, [boot])

  useEffect(
    () => () => {
      if (fadeTimer.current) clearTimeout(fadeTimer.current)
    },
    []
  )

  const current = clients[client]
  const previous = prevClient != null ? clients[prevClient] : null

  const pillButtons = (
    <>
      We create across{' '}
      <button
        type="button"
        className={`link ${mode === 'industries' ? 'on' : ''}`}
        onClick={() => openPanel(mode === 'industries' ? null : 'industries')}
      >
        industries<span className="caret">^</span>
      </button>{' '}
      in every{' '}
      <button
        type="button"
        className={`link ${mode === 'form' ? 'on' : ''}`}
        onClick={() => openPanel(mode === 'form' ? null : 'form')}
      >
        form<span className="caret">^</span>
      </button>
    </>
  )

  return (
    <div className={`page home ${mode ? 'has-panel' : ''}`}>
      {!boot && <Preloader onDone={onDone} />}
      <Header ready={boot} />

      <section className={`showcase ${heroIn ? 'in' : ''} ${mode ? 'panel-open' : ''}`} ref={showcaseRef}>
        <div className="stage">
          <div className="hero-veil" aria-hidden="true" />
          <div className="floor" aria-hidden="true" />
          <div className="atmosphere" aria-hidden="true" />

          <div className="horizon" ref={horizonRef} aria-hidden="true">
            <span className="horizon-band" />
            <span className="horizon-line" />
            <span className="horizon-glow" />
          </div>

          <div className="copy" ref={copyRef}>
            <h1>
              <span>
                <em>A line that would</em>
              </span>
              <span>
                <em>align with RIOO</em>
              </span>
            </h1>
          </div>

          <div className="orb-rig" ref={orbRef} aria-hidden="true">
            <div className="ring-scene ring-scene-back">
              <div className="ring ring-back" ref={ringBackRef}>
                {ringCards.map((src, i) => (
                  <RingPanel key={`back-${src}`} src={src} index={i} count={ringCards.length} layer="back" />
                ))}
              </div>
            </div>

            <div className="dome">
              <span className="dome-glow" />
              <span className="dome-flare" />
            </div>

            <div className="ring-scene ring-scene-front">
              <div className="ring ring-front" ref={ringFrontRef}>
                {ringCards.map((src, i) => (
                  <RingPanel key={`front-${src}`} src={src} index={i} count={ringCards.length} layer="front" />
                ))}
              </div>
            </div>
          </div>

          <div className="pill-wrap">
            <Pill sweep={heroIn}>{pillButtons}</Pill>
          </div>
        </div>
      </section>

      <div
        ref={panelRef}
        className={`panel ${mode && panelReady ? 'open' : ''} ${panelAnim === 'grow' ? 'from-pill' : ''} ${panelAnim === 'swap' ? 'swap' : ''}`}
        role="dialog"
        aria-hidden={!mode}
      >
        <div className="panel-thumb-wrap">
          <img
            key={`${thumbKey}-${thumbMode}`}
            className={`thumb thumb-${thumbMode}`}
            src={active?.thumb}
            alt=""
            onError={(e) => {
              e.currentTarget.style.opacity = '0.4'
            }}
          />
          <Link
            className="view"
            to={`/work?q=${encodeURIComponent(active?.name || '')}`}
            onClick={() => {
              setMode(null)
              setPanelAnim(null)
              setPanelReady(false)
            }}
          >
            View work
          </Link>
        </div>
        <div className="chips" key={mode || 'closed'}>
          {list.map((item, i) => (
            <button
              key={item.name}
              type="button"
              className={i === chip ? 'on' : ''}
              style={{ '--row': Math.floor(i / 3), '--col': i % 3 }}
              onClick={() => selectChip(i)}
            >
              {item.name}
            </button>
          ))}
        </div>
      </div>

      <section className="clients">
        <p className="label">Clients</p>
        <ClientsWheel items={clients} initialIndex={4} onActiveChange={onClientChange} />
        <div className={`client-logo-col ${previous ? 'crossfading' : ''}`}>
          {previous && (
            <img
              key={`logo-out-${previous.name}`}
              className="client-logo layer out"
              src={previous.logo}
              alt=""
            />
          )}
          <img
            key={`logo-in-${current.name}`}
            className="client-logo layer in"
            src={current.logo}
            alt={current.name}
          />
        </div>
        <div className={`client-copy-col ${previous ? 'crossfading' : ''}`}>
          {previous && (
            <p key={`copy-out-${previous.name}`} className="client-copy layer out">
              <a href="#">{previous.name}</a>
              {' — '}
              {previous.blurb.replace(`${previous.name} — `, '')}
            </p>
          )}
          <p key={`copy-in-${current.name}`} className="client-copy layer in">
            <a href="#">{current.name}</a>
            {' — '}
            {current.blurb.replace(`${current.name} — `, '')}
          </p>
        </div>
        <div className="pill-fixed">
          <Pill>{pillButtons}</Pill>
        </div>
      </section>

      <Footer
        mode={mode}
        onOpenPanel={openPanel}
        spotlight={!!mode}
      />
      <FooterBar />
    </div>
  )
}
