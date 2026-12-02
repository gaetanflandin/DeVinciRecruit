import { useEffect, useState } from 'react'
import { BrowserRouter, Routes, Route, Link } from 'react-router-dom'
import Header from './components/Header'
import StudentsPage from './pages/StudentsPage'

function App() {
  const [message, setMessage] = useState('')

  useEffect(() => {
    fetch('/api')
      .then(res => res.json())
      .then(data => setMessage(data.message))
  }, [])

  return (
    <BrowserRouter>
      <Header />
      <nav>
        <Link to="/">Accueil</Link> | <Link to="/greeting">Greeting</Link> | <Link to="/students">Étudiants</Link>
      </nav>

      <Routes>
        <Route path="/" element={<p>Bienvenue sur DeVinciRecruit</p>} />
        <Route path="/greeting" element={<h2>{message}</h2>} />
        <Route path="/students" element={<StudentsPage />} />
      </Routes>
    </BrowserRouter>
  )
}

export default App