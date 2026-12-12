import { lazy, Suspense, useEffect } from 'react'
import { Navigate, Route, Routes, useLocation } from 'react-router-dom'
import Home from './pages/Home'
import Legal from './pages/Legal'

const Work = lazy(() => import('./pages/Work'))
const Project = lazy(() => import('./pages/Project'))
const Services = lazy(() => import('./pages/Services'))
const About = lazy(() => import('./pages/About'))
const Careers = lazy(() => import('./pages/Careers'))
const Contact = lazy(() => import('./pages/Contact'))
const Ask = lazy(() => import('./pages/Ask'))
const Brief = lazy(() => import('./pages/Brief'))

function Scroll() {
  const { pathname } = useLocation()
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])
  return null
}

export default function App() {
  return (
    <>
      <Scroll />
      <Suspense fallback={<div className="page" style={{ padding: '6rem var(--pad)' }}>Loading…</div>}>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/work" element={<Work />} />
          <Route path="/work/:slug" element={<Project />} />
          <Route path="/services" element={<Services />} />
          <Route path="/about" element={<About />} />
          <Route path="/careers" element={<Careers />} />
          <Route path="/contact" element={<Contact />} />
          <Route path="/ask" element={<Ask />} />
          <Route path="/brief" element={<Brief />} />
          <Route
            path="/privacy"
            element={
              <Legal
                title="Privacy"
                body="We collect only what we need to reply to briefs and questions. We do not sell personal data."
              />
            }
          />
          <Route
            path="/terms"
            element={
              <Legal
                title="Terms"
                body="Work shared with RIOO stays confidential until published. Estimates are valid for 30 days unless noted."
              />
            }
          />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Suspense>
    </>
  )
}
