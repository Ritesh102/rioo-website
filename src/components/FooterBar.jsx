import { useState } from 'react'
import { Link } from 'react-router-dom'
import { footerLinks } from '../data/site'

const paths = {
  'Ask a Question': '/ask',
  'Share a Brief': '/brief',
  Work: '/work',
  Services: '/services',
  About: '/about',
  Contact: '/contact',
  Careers: '/careers',
}

export default function FooterBar() {
  const [open, setOpen] = useState(null)

  return (
    <div className="bar">
      {footerLinks.map((item) => (
        <Link key={item} to={paths[item]}>
          {item}
        </Link>
      ))}
      <div className={`drop ${open === 'social' ? 'open' : ''}`}>
        <button onClick={() => setOpen(open === 'social' ? null : 'social')}>Social ^</button>
        <div className="menu">
          <a href="https://instagram.com" target="_blank" rel="noreferrer">
            Instagram
          </a>
          <a href="https://linkedin.com" target="_blank" rel="noreferrer">
            LinkedIn
          </a>
          <a href="https://youtube.com" target="_blank" rel="noreferrer">
            YouTube
          </a>
        </div>
      </div>
      <div className={`drop ${open === 'legal' ? 'open' : ''}`}>
        <button onClick={() => setOpen(open === 'legal' ? null : 'legal')}>Legal ^</button>
        <div className="menu">
          <Link to="/privacy">Privacy</Link>
          <Link to="/terms">Terms</Link>
        </div>
      </div>
    </div>
  )
}
