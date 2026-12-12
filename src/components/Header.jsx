import { useEffect, useRef, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import Logo from './Logo'
import { nav } from '../data/site'

export default function Header({ ready = true }) {
  const { pathname } = useLocation()
  const [hide, setHide] = useState(false)
  const [open, setOpen] = useState(false)
  const lastY = useRef(0)

  useEffect(() => {
    const onScroll = () => {
      const y = window.scrollY
      setHide(y > lastY.current && y > 80)
      lastY.current = y
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  useEffect(() => {
    setOpen(false)
  }, [pathname])

  const active = (item) => {
    if (item === 'Work') return pathname.startsWith('/work')
    return pathname === `/${item.toLowerCase()}`
  }

  return (
    <>
      <header className={`header ${ready ? 'ready' : ''} ${hide && !open ? 'hide' : ''}`}>
        <Link to="/" aria-label="RIOO home">
          <Logo />
        </Link>
        <nav className="nav" aria-label="Primary">
          {nav.map((item) => (
            <Link
              key={item}
              to={`/${item.toLowerCase()}`}
              className={`${active(item) ? 'active' : ''} ${pathname !== '/' && !active(item) ? 'dim' : ''}`}
            >
              {item}
            </Link>
          ))}
        </nav>
        <button className="menu-btn" aria-label="Open menu" onClick={() => setOpen(true)}>
          <span />
          <span />
          <span />
        </button>
      </header>

      <div className={`sheet ${open ? 'open' : ''}`} aria-hidden={!open}>
        <button className="close" onClick={() => setOpen(false)}>
          Close
        </button>
        {nav.map((item) => (
          <Link key={item} to={`/${item.toLowerCase()}`} onClick={() => setOpen(false)}>
            {item}
          </Link>
        ))}
      </div>
    </>
  )
}
