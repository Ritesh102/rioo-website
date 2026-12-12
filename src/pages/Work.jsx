import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import gsap from 'gsap'
import { Flip } from 'gsap/Flip'
import Header from '../components/Header'
import FooterBar from '../components/FooterBar'
import { filters } from '../data/site'
import '../styles/work.css'

gsap.registerPlugin(Flip)

const easeOut = 'cubic-bezier(0.16, 1, 0.3, 1)'
const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

function columnCount() {
  if (typeof window === 'undefined') return 3
  if (window.innerWidth <= 640) return 1
  if (window.innerWidth <= 1000) return 2
  return 3
}

function packColumns(items, count) {
  const cols = Array.from({ length: count }, () => [])
  const heights = Array(count).fill(0)
  for (const item of items) {
    let i = 0
    for (let j = 1; j < count; j++) if (heights[j] < heights[i]) i = j
    cols[i].push(item)
    heights[i] += item.height || 400
  }
  return cols
}

function placeholderSrc(p) {
  return (
    'data:image/svg+xml,' +
    encodeURIComponent(
      `<svg xmlns="http://www.w3.org/2000/svg" width="${p.width}" height="${p.height}"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#2a2a2a"/><stop offset="1" stop-color="#111"/><stop offset=".4" stop-color="#3a2030"/></linearGradient></defs><rect width="100%" height="100%" fill="url(#g)"/><text x="50%" y="50%" fill="#777" font-family="Inter,sans-serif" font-size="20" text-anchor="middle" dominant-baseline="middle">${p.title}</text></svg>`
    )
  )
}

export default function Work() {
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const [projects, setProjects] = useState([])
  const [filter, setFilter] = useState('All')
  const [open, setOpen] = useState(false)
  const [ready, setReady] = useState(false)
  const [hover, setHover] = useState(null)
  const [cols, setCols] = useState(3)
  const [footerIn, setFooterIn] = useState(false)
  const gridRef = useRef(null)
  const sortRef = useRef(null)
  const midColRef = useRef(null)
  const prevFilter = useRef('All')
  const videoRefs = useRef(new Map())

  useEffect(() => {
    fetch('/api/projects')
      .then((r) => r.json())
      .then((rows) => {
        setProjects(rows)
        requestAnimationFrame(() => setReady(true))
      })
  }, [])

  useEffect(() => {
    const onResize = () => setCols(columnCount())
    onResize()
    window.addEventListener('resize', onResize)
    return () => window.removeEventListener('resize', onResize)
  }, [])

  useEffect(() => {
    const q = params.get('q')
    if (!q || !projects.length) return
    const match = filters.find((f) => f.toLowerCase().includes(q.toLowerCase().slice(0, 6)))
    if (match && match !== 'All') {
      const first = projects.find((p) => p.category === match)
      if (first) navigate(`/work/${first.slug}`, { replace: true })
    }
  }, [params, projects, navigate])

  const visible = useMemo(() => {
    if (filter === 'All') return projects
    return projects.filter((p) => p.category === filter)
  }, [projects, filter])

  const columns = useMemo(() => packColumns(visible, cols), [visible, cols])

  useEffect(() => {
    if (!open) return
    const onKey = (e) => {
      if (e.key === 'Escape') setOpen(false)
    }
    const onPointer = (e) => {
      if (sortRef.current && !sortRef.current.contains(e.target)) setOpen(false)
    }
    window.addEventListener('keydown', onKey)
    window.addEventListener('pointerdown', onPointer)
    return () => {
      window.removeEventListener('keydown', onKey)
      window.removeEventListener('pointerdown', onPointer)
    }
  }, [open])

  useEffect(() => {
    const root = gridRef.current
    if (!root || !ready) return
    const cards = [...root.querySelectorAll('.card')]
    const motionOff = reduced()

    cards.forEach((card) => {
      card.classList.remove('in')
      card.style.transitionDelay = ''
    })

    let delayIndex = 0
    columns.forEach((col) => {
      col.forEach((p) => {
        const card = root.querySelector(`[data-flip-id="${p.slug}"]`)
        if (!card) return
        if (motionOff) {
          card.classList.add('in')
          return
        }
        card.style.transitionDelay = `${delayIndex * 0.05}s`
        delayIndex += 1
      })
    })

    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('in')
            io.unobserve(entry.target)
          }
        })
      },
      { threshold: 0.12 }
    )
    cards.forEach((card) => io.observe(card))
    return () => io.disconnect()
  }, [columns, ready])

  useEffect(() => {
    const prev = prevFilter.current
    prevFilter.current = filter
    if (prev === filter || filter !== 'All' || reduced()) return
    const root = gridRef.current
    if (!root) return
    const state = Flip.getState(root.querySelectorAll('.card'))
    requestAnimationFrame(() => {
      Flip.from(state, {
        absolute: true,
        duration: 0.7,
        ease: 'power2.inOut',
        stagger: 0.02,
      })
    })
  }, [filter, columns])

  useEffect(() => {
    const mid = midColRef.current
    if (!mid || cols < 3 || reduced()) return
    const onScroll = () => {
      const y = window.scrollY * 0.1
      mid.style.transform = `translateY(${y}px)`
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => {
      window.removeEventListener('scroll', onScroll)
      mid.style.transform = ''
    }
  }, [cols, columns])

  useEffect(() => {
    const root = gridRef.current
    if (!root) return
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) setFooterIn(true)
      },
      { threshold: 0.05, rootMargin: '0px 0px -10% 0px' }
    )
    io.observe(root)
    return () => io.disconnect()
  }, [projects])

  const goCategory = (item) => {
    setOpen(false)
    if (item === 'All') {
      setFilter('All')
      const grid = gridRef.current
      if (grid) {
        const top = grid.getBoundingClientRect().top + window.scrollY - 100
        if (grid.getBoundingClientRect().top < 80) {
          window.scrollTo({ top, behavior: reduced() ? 'auto' : 'smooth' })
        }
      }
      return
    }
    const first = projects.find((p) => p.category === item)
    if (first) navigate(`/work/${first.slug}`, { state: { fromSort: true } })
    else setFilter(item)
  }

  const onCardClick = (e, p) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
    e.preventDefault()
    const card = e.currentTarget
    navigate(`/work/${p.slug}`, {
      state: {
        fromWork: true,
        flipId: p.slug,
        rect: card.getBoundingClientRect().toJSON?.() ?? {
          top: card.getBoundingClientRect().top,
          left: card.getBoundingClientRect().left,
          width: card.getBoundingClientRect().width,
          height: card.getBoundingClientRect().height,
        },
      },
    })
  }

  const onEnter = (p) => {
    setHover(p.id)
    const vid = videoRefs.current.get(p.slug)
    if (vid) {
      vid.currentTime = 0
      vid.play().catch(() => {})
    }
  }

  const onLeave = (p) => {
    setHover(null)
    const vid = videoRefs.current.get(p.slug)
    if (vid) {
      vid.pause()
      vid.currentTime = 0
    }
  }

  return (
    <div className="page">
      <Header ready />
      <main className="work">
        <div
          ref={sortRef}
          className={`sort ${ready ? 'in' : ''} ${open ? 'open' : ''}`}
          style={{ '--ease-out': easeOut }}
        >
          <button className="sort-btn" type="button" onClick={() => setOpen(!open)}>
            <span>Sort By{filter !== 'All' ? `: ${filter}` : ''}</span>
            <span className="arrow" aria-hidden>
              ›
            </span>
          </button>
          <div className="sort-menu" role="listbox">
            {filters.map((item, i) => (
              <button
                key={item}
                type="button"
                role="option"
                aria-selected={filter === item}
                className={filter === item ? 'on' : ''}
                style={{ '--i': i }}
                onClick={() => goCategory(item)}
              >
                {item}
              </button>
            ))}
          </div>
        </div>

        <div
          className={`grid ${hover ? 'dim' : ''}`}
          ref={gridRef}
          onMouseLeave={() => setHover(null)}
        >
          {columns.map((col, ci) => (
            <div
              key={ci}
              className="col"
              ref={ci === 1 && cols === 3 ? midColRef : undefined}
            >
              {col.map((p) => (
                <Link
                  key={p.id}
                  to={`/work/${p.slug}`}
                  className="card"
                  data-flip-id={p.slug}
                  style={{ minHeight: `${Math.max(220, p.height * 0.55)}px` }}
                  onClick={(e) => onCardClick(e, p)}
                  onMouseEnter={() => onEnter(p)}
                  onMouseLeave={() => onLeave(p)}
                >
                  <img
                    src={p.image}
                    alt=""
                    width={p.width}
                    height={p.height}
                    onError={(e) => {
                      e.currentTarget.src = placeholderSrc(p)
                    }}
                  />
                  {p.video ? (
                    <video
                      ref={(el) => {
                        if (el) videoRefs.current.set(p.slug, el)
                        else videoRefs.current.delete(p.slug)
                      }}
                      src={p.video}
                      muted
                      loop
                      playsInline
                      preload="metadata"
                    />
                  ) : null}
                  <div className="meta">
                    <strong>{p.title}</strong>
                    <span>{p.client}</span>
                  </div>
                </Link>
              ))}
            </div>
          ))}
        </div>
      </main>
      <div className={`work-footer ${footerIn ? 'in' : ''}`}>
        <FooterBar />
      </div>
    </div>
  )
}
