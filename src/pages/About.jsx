import Header from '../components/Header'
import Footer from '../components/Footer'
import '../styles/pages.css'

export default function About() {
  return (
    <div className="page">
      <Header ready />
      <main className="simple">
        <h1>About RIOO</h1>
        <p>
          RIOO is a Bangalore-based creative agency working across film, social, brand, and
          digital. We build work that gets noticed — and remembered.
        </p>
        <p>
          From first strategy to final frame, we stay close to the brief and closer to the
          culture it needs to live in.
        </p>
      </main>
      <Footer fixedPill={false} />
    </div>
  )
}
