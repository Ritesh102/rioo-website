import Header from '../components/Header'
import FooterBar from '../components/FooterBar'
import '../styles/pages.css'

export default function Legal({ title, body }) {
  return (
    <div className="page">
      <Header ready />
      <main className="simple">
        <h1>{title}</h1>
        <p>{body}</p>
      </main>
      <FooterBar />
    </div>
  )
}
