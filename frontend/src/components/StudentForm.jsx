// components/StudentForm.jsx
import { useState } from 'react'

const EMPTY = { firstName: '', lastName: '', email: '', studentId: '', program: '', year: 1 }

export default function StudentForm({ onCreated }) {
  const [form, setForm] = useState(EMPTY)
  const [error, setError] = useState('')

  // Un seul handler pour tous les champs : il utilise l'attribut "name" de l'input
  function handleChange(e) {
    setForm({ ...form, [e.target.name]: e.target.value })
  }

  async function handleSubmit(e) {
    e.preventDefault() // empêche le rechargement de la page

    const res = await fetch('/api/students', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...form, year: Number(form.year) }),
    })

    if (!res.ok) {
      const data = await res.json()
      setError(data.error) // ex: "A student with this email or studentId already exists"
      return
    }

    setError('')
    setForm(EMPTY)
    onCreated()
  }

  return (
    <form onSubmit={handleSubmit}>
      <input name="firstName" value={form.firstName} onChange={handleChange} placeholder="Prénom" />
      <input name="lastName" value={form.lastName} onChange={handleChange} placeholder="Nom" />
      <input name="email" type="email" value={form.email} onChange={handleChange} placeholder="Email" />
      <input name="studentId" value={form.studentId} onChange={handleChange} placeholder="N° étudiant (E2024001)" />
      <input name="program" value={form.program} onChange={handleChange} placeholder="Programme" />
      <input name="year" type="number" min="1" max="5" value={form.year} onChange={handleChange} />
      <button type="submit">Ajouter</button>
      {error && <p style={{ color: 'red' }}>{error}</p>}
    </form>
  )
}