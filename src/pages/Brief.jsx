import { useState } from 'react'
import Header from '../components/Header'
import FooterBar from '../components/FooterBar'
import '../styles/pages.css'

export default function Brief() {
  const [ok, setOk] = useState(false)

  return (
    <div className="page">
      <Header ready />
      <main className="simple">
        <h1>Share a Brief</h1>
        <p>Drop the essentials. Timeline, budget band, and what success looks like.</p>
        {ok ? (
          <p className="ok">Brief received — talk soon.</p>
        ) : (
          <form
            onSubmit={(e) => {
              e.preventDefault()
              setOk(true)
            }}
          >
            <input name="brand" placeholder="Brand" required />
            <input name="email" type="email" placeholder="Email" required />
            <textarea name="brief" placeholder="The brief" required />
            <button className="submit" type="submit">
              Share brief
            </button>
          </form>
        )}
      </main>
      <FooterBar />
    </div>
  )
}
