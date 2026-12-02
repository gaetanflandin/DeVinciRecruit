// pages/StudentsPage.jsx
import useStudents from '../hooks/useStudents'
import StudentForm from '../components/StudentForm'
import StudentRow from '../components/StudentRow'

export default function StudentsPage() {
  const { students, loading, error, reload, deleteStudent, nextYear } = useStudents()

  if (loading) return <p>Chargement des étudiants...</p>
  if (error) return <p style={{ color: 'red' }}>Erreur : {error}</p>

  return (
    <div>
      <h2>Étudiants</h2>
      <StudentForm onCreated={reload} />
      <button onClick={reload}>Rafraîchir</button>

      {students.length === 0 ? (
        <p>Aucun étudiant pour le moment.</p>
      ) : (
        <ul>
          {students.map((s) => (
            <StudentRow key={s.id} student={s} onDelete={deleteStudent} onNextYear={nextYear} />
          ))}
        </ul>
      )}
    </div>
  )
}