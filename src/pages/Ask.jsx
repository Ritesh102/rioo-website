import { useState } from 'react'
import Header from '../components/Header'
import FooterBar from '../components/FooterBar'
import '../styles/pages.css'

export default function Ask() {
  const [ok, setOk] = useState(false)

  return (
    <div className="page">
      <Header ready />
      <main className="simple">
        <h1>Ask a Question</h1>
        <p>Tell us what you need. We will get back to you.</p>
        {ok ? (
          <p className="ok">Thanks — we got your note.</p>
        ) : (
          <form
            onSubmit={(e) => {
              e.preventDefault()
              setOk(true)
            }}
          >
            <input name="name" placeholder="Name" required />
            <input name="email" type="email" placeholder="Email" required />
            <textarea name="q" placeholder="Your question" required />
            <button className="submit" type="submit">
              Send
            </button>
          </form>
        )}
      </main>
      <FooterBar />
    </div>
  )
}
