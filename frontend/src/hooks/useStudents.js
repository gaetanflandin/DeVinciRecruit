// hooks/useStudents.js
import { useEffect, useState } from 'react'

export default function useStudents() {
  const [students, setStudents] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  async function loadStudents() {
    try {
      setError('')
      setLoading(true)
      const res = await fetch('/api/students')
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      setStudents(await res.json())
    } catch (e) {
      setError(e.message)
    } finally {
      setLoading(false)
    }
  }

  async function deleteStudent(id) {
    const res = await fetch(`/api/students/${id}`, { method: 'DELETE' })
    if (res.ok) {
      setStudents((prev) => prev.filter((s) => s.id !== id))
    }
  }

  async function nextYear(id, year) {
    const res = await fetch(`/api/students/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ year }),
    })
    if (res.ok) {
      const updated = await res.json()
      setStudents((prev) => prev.map((s) => (s.id === id ? updated : s)))
    }
  }

  useEffect(() => {
    loadStudents()
  }, [])

  return { students, loading, error, reload: loadStudents, deleteStudent, nextYear }
}