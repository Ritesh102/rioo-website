import Header from '../components/Header'
import FooterBar from '../components/FooterBar'
import '../styles/pages.css'

const roles = [
  { title: 'Motion Designer', place: 'Bengaluru · Full-time' },
  { title: 'Social Strategist', place: 'Bengaluru · Full-time' },
  { title: 'Producer', place: 'Mumbai · Contract' },
]

export default function Careers() {
  return (
    <div className="page">
      <Header ready />
      <main className="simple">
        <h1>Careers</h1>
        <p>Open roles at RIOO. Send a short note and a link to your work.</p>
        <div className="jobs">
          {roles.map((r) => (
            <article key={r.title}>
              <h3>{r.title}</h3>
              <p>{r.place}</p>
            </article>
          ))}
        </div>
      </main>
      <FooterBar />
    </div>
  )
}
