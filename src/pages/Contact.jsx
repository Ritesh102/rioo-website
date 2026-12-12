import { Link } from 'react-router-dom'
import Header from '../components/Header'
import FooterBar from '../components/FooterBar'
import '../styles/pages.css'

export default function Contact() {
  return (
    <div className="page">
      <Header ready />
      <main className="simple">
        <h1>Contact</h1>
        <p>A global driven creative agency based in India.</p>
        <p>#123 Address, Road, Area Bangalore 560004</p>
        <p style={{ marginTop: '2rem' }}>
          <Link to="/ask" style={{ textDecoration: 'underline', marginRight: '1.5rem' }}>
            Ask a Question
          </Link>
          <Link to="/brief" style={{ fontWeight: 600 }}>
            Share a Brief
          </Link>
        </p>
      </main>
      <FooterBar />
    </div>
  )
}
