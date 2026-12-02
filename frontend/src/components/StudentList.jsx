// components/StudentList.jsx
import { useEffect, useState } from 'react'
import StudentRow from './StudentRow'

export default function StudentList() {
  const [students, setStudents] = useState([])

  useEffect(() => {
    fetch('/api/students')
      .then((res) => res.json())
      .then((data) => setStudents(data))
  }, [])

  async function handleDelete(id) {
    const res = await fetch(`/api/students/${id}`, { method: 'DELETE' })
    if (res.ok) {
      setStudents((prev) => prev.filter((s) => s.id !== id))
    }
  }

  async function handleNextYear(id, nextYear) {
    const res = await fetch(`/api/students/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ year: nextYear }),
    })
    if (res.ok) {
      const updated = await res.json()
      // On remplace l'ancien étudiant par la version renvoyée par l'API
      setStudents((prev) => prev.map((s) => (s.id === id ? updated : s)))
    }
  }

  if (students.length === 0) return <p>Aucun étudiant pour le moment.</p>

  return (
    <ul>
      {students.map((s) => (
        <StudentRow key={s.id} student={s} onDelete={handleDelete} onNextYear={handleNextYear} />
      ))}
    </ul>
  )
}