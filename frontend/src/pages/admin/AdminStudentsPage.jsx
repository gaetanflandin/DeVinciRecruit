import PropTypes from 'prop-types'
import { useState } from 'react'
import Card from '../../components/ui/Card'
import ConfirmButton from '../../components/ui/ConfirmButton'
import { TextField } from '../../components/ui/Fields'
import PageHeader from '../../components/ui/PageHeader'
import { Alert, EmptyState, QueryState } from '../../components/ui/States'
import { useDeleteStudent, useStudents } from '../../features/students/hooks'
import { errorMessage } from '../../lib/errors'
import { fullName, yearLabel } from '../../lib/format'

const DELETE_MESSAGES = {
  404: 'Ce profil a déjà été supprimé.',
  409: 'Cet étudiant a un entretien réservé : annulez-le avant de supprimer son profil.',
}

function StudentRow({ student, onDeleted }) {
  const deleteStudent = useDeleteStudent()
  const [error, setError] = useState(null)

  async function handleDelete() {
    setError(null)
    try {
      await deleteStudent.mutateAsync(student.id)
      onDeleted(fullName(student))
    } catch (err) {
      setError(errorMessage(err, DELETE_MESSAGES))
    }
  }

  return (
    <li className="flex flex-col gap-3 px-5 py-4">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="min-w-0">
          <p className="truncate font-medium text-ink">{fullName(student)}</p>
          <p className="truncate text-sm text-muted">{student.email}</p>
          <p className="tabular text-xs text-muted">
            {student.studentId} · {student.program} · {yearLabel(student.year)}
          </p>
        </div>
        <ConfirmButton
          variant="danger"
          size="sm"
          title={`Supprimer le profil de ${fullName(student)} ?`}
          description="Le profil n'apparaîtra plus sur la plateforme. Son adresse email reste réservée."
          confirmLabel="Supprimer"
          loading={deleteStudent.isPending}
          onConfirm={handleDelete}
        >
          Supprimer
        </ConfirmButton>
      </div>
      {error && <Alert>{error}</Alert>}
    </li>
  )
}

StudentRow.propTypes = {
  student: PropTypes.shape({
    id: PropTypes.number.isRequired,
    firstName: PropTypes.string.isRequired,
    lastName: PropTypes.string.isRequired,
    email: PropTypes.string.isRequired,
    studentId: PropTypes.string,
    program: PropTypes.string,
    year: PropTypes.oneOfType([PropTypes.number, PropTypes.string]),
  }).isRequired,
  onDeleted: PropTypes.func.isRequired,
}

const matches = (student, search) =>
  [student.firstName, student.lastName, student.email, student.studentId].some((value) => String(value ?? '').toLowerCase().includes(search))

export default function AdminStudentsPage() {
  const students = useStudents()
  const [search, setSearch] = useState('')
  const [deleted, setDeleted] = useState(null)

  return (
    <div>
      <PageHeader eyebrow="Administration" title="Étudiants" description="Consultez les profils étudiants inscrits et supprimez ceux qui n'ont plus lieu d'être." />

      {deleted && (
        <div className="mb-6">
          <Alert tone="success">Le profil de {deleted} a été supprimé.</Alert>
        </div>
      )}

      <QueryState
        query={students}
        isEmpty={(list) => list.length === 0}
        empty={<EmptyState title="Aucun étudiant inscrit" description="Les profils apparaîtront ici après leur inscription." />}
      >
        {(list) => {
          const term = search.trim().toLowerCase()
          const filtered = term ? list.filter((student) => matches(student, term)) : list
          return (
            <div className="flex flex-col gap-4">
              <div className="flex flex-wrap items-end justify-between gap-4">
                <TextField label="Rechercher" type="search" placeholder="Nom, email ou numéro étudiant" className="w-full sm:max-w-sm" value={search} onChange={(event) => setSearch(event.target.value)} />
                <p className="tabular text-sm text-muted" aria-live="polite">
                  {filtered.length} profil(s)
                </p>
              </div>
              {filtered.length === 0 ? (
                <EmptyState title="Aucun résultat" description="Aucun profil ne correspond à cette recherche." />
              ) : (
                <Card as="ul" className="divide-y divide-line">
                  {filtered.map((student) => (
                    <StudentRow key={student.id} student={student} onDeleted={setDeleted} />
                  ))}
                </Card>
              )}
            </div>
          )
        }}
      </QueryState>
    </div>
  )
}
