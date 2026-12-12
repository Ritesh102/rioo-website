import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import gsap from 'gsap'
import Header from '../components/Header'
import FooterBar from '../components/FooterBar'
import ReelRow from '../components/ReelRow'
import CaseMedia from '../components/CaseMedia'
import '../styles/work.css'
import '../styles/project.css'

const DEFAULT_STATS = [
  { value: '1.2M+', label: 'Views on content' },
  { value: '70K+', label: 'Engagement across overall content' },
  { value: '200+', label: 'UGC responses shared by consumers' },
  { value: '2.3M+', label: 'Views on creator-led content' },
  { value: '231K+', label: 'Engagement across creator content' },
  { value: '3.5x', label: 'Jump in overall sales' },
]

function parseJson(value, fallback) {
  if (!value) return fallback
  try {
    return JSON.parse(value)
  } catch {
    return fallback
  }
}

function parseTags(project) {
  if (project.tags) {
    return project.tags
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean)
  }
  return [project.category, project.client].filter(Boolean)
}

function layoutFor(category) {
  if (category === 'TVCs') return 'tvcs'
  if (category === 'Branding Projects') return 'branding'
  if (category === 'Social Media Management') return 'social'
  if (category.includes('Web') || category === 'Performance & SEO') return 'web'
  return 'tvcs'
}

function sideTitle(category) {
  if (category === 'TVCs') return 'For TVCs'
  if (category === 'Branding Projects') return 'For Brand Identity'
  if (category === 'Social Media Management') return 'For Social Media Management'
  return `For ${category}`
}

function reduced() {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

function formatCount(target, t) {
  const m = String(target).match(/^([\d.]+)(.*)$/)
  if (!m) return target
  const num = parseFloat(m[1])
  const suffix = m[2] || ''
  if (Number.isNaN(num)) return target
  const decimals = String(m[1]).includes('.') ? 1 : 0
  return `${(num * t).toFixed(decimals)}${suffix}`
}

function StatGrid({ stats, playKey }) {
  const [display, setDisplay] = useState(stats.map(() => '0'))

  useEffect(() => {
    if (reduced()) {
      setDisplay(stats.map((s) => s.value))
      return
    }
    setDisplay(stats.map(() => '0'))
    const start = performance.now()
    const dur = 900
    let raf
    const tick = (now) => {
      const t = Math.min(1, (now - start) / dur)
      const eased = 1 - Math.pow(1 - t, 3)
      setDisplay(stats.map((s) => formatCount(s.value, eased)))
      if (t < 1) raf = requestAnimationFrame(tick)
      else setDisplay(stats.map((s) => s.value))
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [stats, playKey])

  return (
    <div className="stats">
      {stats.map((s, i) => (
        <article key={`${s.label}-${i}`}>
          <b>{display[i]}</b>
          <span>{s.label}</span>
        </article>
      ))}
    </div>
  )
}

export default function Project() {
  const { slug } = useParams()
  const location = useLocation()
  const navigate = useNavigate()
  const [project, setProject] = useState(null)
  const [display, setDisplay] = useState(null)
  const [list, setList] = useState([])
  const [entered, setEntered] = useState(false)
  const [deckHidden, setDeckHidden] = useState(false)
  const [switchKey, setSwitchKey] = useState(0)
  const sideRef = useRef(null)
  const sideListRef = useRef(null)
  const mainRef = useRef(null)
  const flipTargetRef = useRef(null)
  const enterState = useRef(location.state)
  const switching = useRef(false)

  useEffect(() => {
    let alive = true
    fetch(`/api/projects/${slug}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((row) => {
        if (!alive || !row) return
        setProject(row)
      })
    fetch('/api/projects')
      .then((r) => r.json())
      .then((rows) => {
        if (alive) setList(rows)
      })
    return () => {
      alive = false
    }
  }, [slug])

  useEffect(() => {
    if (!project) return
    if (!display) {
      setDisplay(project)
      return
    }
    if (project.slug === display.slug) return
    if (reduced()) {
      setDisplay(project)
      setSwitchKey((k) => k + 1)
      window.scrollTo(0, 0)
      return
    }
    if (switching.current) return
    switching.current = true
    const main = mainRef.current
    const items = main?.querySelectorAll('.enter-item, .enter-late')
    if (!items?.length) {
      setDisplay(project)
      switching.current = false
      return
    }
    gsap.to(items, {
      autoAlpha: 0,
      y: -12,
      duration: 0.28,
      stagger: 0.02,
      ease: 'power2.in',
      onComplete: () => {
        window.scrollTo({ top: 0, behavior: 'smooth' })
        setDisplay(project)
        setSwitchKey((k) => k + 1)
        requestAnimationFrame(() => {
          const next = mainRef.current?.querySelectorAll('.enter-item, .enter-late')
          if (next?.length) {
            gsap.fromTo(
              next,
              { autoAlpha: 0, y: 16 },
              {
                autoAlpha: 1,
                y: 0,
                duration: 0.45,
                stagger: 0.06,
                ease: 'power2.out',
                onComplete: () => {
                  switching.current = false
                },
              }
            )
          } else {
            switching.current = false
          }
        })
      },
    })
  }, [project, display])

  useEffect(() => {
    const listEl = sideListRef.current
    if (!listEl) return
    const onScroll = () => {
      const atEnd = listEl.scrollTop + listEl.clientHeight >= listEl.scrollHeight - 8
      setDeckHidden(atEnd || listEl.scrollHeight <= listEl.clientHeight + 4)
    }
    onScroll()
    listEl.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll)
    return () => {
      listEl.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll)
    }
  }, [display, list])

  useEffect(() => {
    if (!display || entered) return
    const fromWork = enterState.current?.fromWork
    const motionOff = reduced()

    if (motionOff) {
      setEntered(true)
      return
    }

    const side = sideRef.current
    const main = mainRef.current
    if (!side || !main) return

    const ctx = gsap.context(() => {
      gsap.set(side, { autoAlpha: 0, x: -36 })
      gsap.set(side.querySelectorAll('.side-card'), { autoAlpha: 0, y: 12 })
      gsap.set(main.querySelectorAll('.enter-item, .enter-late'), { autoAlpha: 0, y: 16 })

      const tl = gsap.timeline({
        defaults: { ease: 'power2.out' },
        onComplete: () => setEntered(true),
      })

      if (fromWork && flipTargetRef.current && enterState.current?.rect) {
        const target = flipTargetRef.current
        const rect = enterState.current.rect
        gsap.set(target, {
          position: 'fixed',
          top: rect.top,
          left: rect.left,
          width: rect.width,
          height: rect.height,
          zIndex: 40,
          borderRadius: 16,
          overflow: 'hidden',
        })
        tl.to(target, {
          top: () => target.parentElement.getBoundingClientRect().top,
          left: () => target.parentElement.getBoundingClientRect().left,
          width: () => target.parentElement.getBoundingClientRect().width,
          height: () => Math.max(220, target.parentElement.getBoundingClientRect().width * 0.55),
          duration: 0.85,
          ease: 'power2.inOut',
          onComplete: () => {
            gsap.set(target, { clearProps: 'all' })
          },
        })
      }

      tl.to(side, { autoAlpha: 1, x: 0, duration: 0.55 }, fromWork ? 0.15 : 0)
        .to(
          side.querySelectorAll('.side-card'),
          { autoAlpha: 1, y: 0, duration: 0.4, stagger: 0.05 },
          '-=0.25'
        )
        .to(main.querySelector('.title-mask'), { autoAlpha: 1, y: 0, duration: 0.5 }, '-=0.1')
        .to(main.querySelectorAll('.tags span'), { autoAlpha: 1, y: 0, duration: 0.35, stagger: 0.06 }, '-=0.2')
        .to(main.querySelectorAll('.blocks > div'), { autoAlpha: 1, y: 0, duration: 0.4, stagger: 0.08 }, '-=0.15')
        .to(main.querySelectorAll('.enter-late'), { autoAlpha: 1, y: 0, duration: 0.45, stagger: 0.08 }, '-=0.1')
    })

    enterState.current = null
    navigate(location.pathname, { replace: true, state: {} })
    return () => ctx.revert()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [display])

  const related = useMemo(
    () => (display ? list.filter((p) => p.category === display.category) : []),
    [list, display]
  )

  if (!display) {
    return (
      <div className="page">
        <Header ready />
        <main className="project">
          <p>Loading…</p>
        </main>
      </div>
    )
  }

  const kind = layoutFor(display.category)
  const tags = parseTags(display)
  const media = parseJson(display.media_json, {
    hero: display.image,
    banner: null,
    portraits: [null, null, null],
    closing: null,
  })
  const stats = parseJson(display.stats_json, DEFAULT_STATS)
  const reels = parseJson(display.reels_json, {
    row1: [1, 2, 3, 4].map(() => display.image),
    row2: [5, 6, 7, 8].map(() => display.image),
  })

  return (
    <div className="page">
      <Header ready />
      <main className={`case ${kind} ${entered ? 'entered' : ''}`}>
        <aside className="side" ref={sideRef}>
          <p className="side-title">{sideTitle(display.category)}</p>
          <div className="side-scroll" ref={sideListRef}>
            <Link to="/work" className="side-card">
              <span className="thumb" />
              <span>
                <strong>View All</strong>
                <small>Back to the full grid</small>
              </span>
            </Link>
            {related.map((p) => (
              <Link
                key={p.id}
                to={`/work/${p.slug}`}
                className={`side-card ${p.slug === slug ? 'on' : ''}`}
              >
                <img src={p.image} alt="" />
                <span>
                  <strong>{p.title}</strong>
                  <small>{p.summary}</small>
                </span>
              </Link>
            ))}
          </div>
          <div className={`side-deck ${deckHidden ? 'hide' : ''}`} aria-hidden>
            <span />
            <span />
          </div>
        </aside>

        <div className="main" ref={mainRef}>
          <div className="title-mask enter-item">
            <h1>{display.title}</h1>
          </div>
          <div className="tags">
            {tags.map((tag) => (
              <span key={tag} className="enter-item">
                {tag}
              </span>
            ))}
          </div>

          <div className="blocks">
            <div className="enter-item">
              <strong>Strategy</strong>
              <p>{display.strategy || display.summary}</p>
            </div>
            <div className="enter-item">
              <strong>Our Approach</strong>
              <p>
                {display.approach ||
                  'We stayed close to the brief and built the work for how people actually meet the brand.'}
              </p>
            </div>
            <div className="enter-item">
              <strong>The Result</strong>
              <p>
                {display.result ||
                  'A clear piece of work that holds up in the cut, on the shelf, and in the feed.'}
              </p>
            </div>
          </div>

          {kind !== 'social' && (
            <div className="enter-late flip-home" ref={flipTargetRef}>
              <CaseMedia
                className="hero-media"
                image={kind === 'branding' ? media.hero || display.image : display.image}
                video={display.video}
                alt={display.title}
              />
            </div>
          )}

          {kind === 'branding' && (
            <>
              <div className="enter-late">
                <CaseMedia className="banner" image={media.banner || display.image} />
              </div>
              <div className="portraits enter-late">
                {(media.portraits || [null, null, null]).map((src, i) => (
                  <CaseMedia key={i} className="portrait" image={src || display.image} />
                ))}
              </div>
              <div className="enter-late">
                <CaseMedia
                  className="hero-media closing"
                  image={media.closing || display.image}
                  video={null}
                />
              </div>
            </>
          )}

          {kind === 'web' && (
            <>
              <h2 className="enter-late">See the highlights of this website</h2>
              <div className="highlights enter-late">
                <div />
                <div />
                <div />
                <div />
              </div>
            </>
          )}

          {kind === 'social' && (
            <>
              <div className="enter-late">
                <StatGrid stats={stats} playKey={`${display.slug}-${switchKey}`} />
              </div>
              <div className="reels enter-late">
                <ReelRow items={reels.row1 || []} />
                <ReelRow items={reels.row2 || []} />
              </div>
              <div className="enter-late flip-home" ref={flipTargetRef}>
                <CaseMedia className="hero-media" image={display.image} video={display.video} alt="" />
              </div>
            </>
          )}

          {kind === 'tvcs' && (
            <>
              <p className="bts enter-late">Behind the scenes</p>
              <div className="enter-late">
                <CaseMedia
                  className="hero-media"
                  image={display.bts_image || display.image}
                  video={display.bts_video}
                  alt="Behind the scenes"
                />
              </div>
            </>
          )}
        </div>
      </main>
      <FooterBar />
    </div>
  )
}
