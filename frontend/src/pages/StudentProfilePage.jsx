import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import Button from '../components/ui/Button'
import Card from '../components/ui/Card'
import ConfirmButton from '../components/ui/ConfirmButton'
import PageHeader from '../components/ui/PageHeader'
import { Alert, EmptyState, QueryState } from '../components/ui/States'
import useSession from '../features/session/useSession'
import { useDeleteStudent, useStudent, useUpdateStudent } from '../features/students/hooks'
import StudentForm from '../features/students/StudentForm'
import { errorMessage } from '../lib/errors'
import { formatDate, fullName, initials, yearLabel } from '../lib/format'

export default function StudentProfilePage() {
  const { session, updateSession, signOut } = useSession()
  const navigate = useNavigate()
  const student = useStudent(session.studentId)
  const updateStudent = useUpdateStudent(session.studentId)
  const deleteStudent = useDeleteStudent()
  const [saved, setSaved] = useState(false)
  const [deleteError, setDeleteError] = useState(null)

  async function handleUpdate(values) {
    setSaved(false)
    const updated = await updateStudent.mutateAsync(values)
    updateSession({ name: fullName(updated) })
    setSaved(true)
  }

  async function handleDelete() {
    setDeleteError(null)
    try {
      await deleteStudent.mutateAsync(session.studentId)
      signOut()
      navigate('/', { replace: true })
    } catch (error) {
      setDeleteError(errorMessage(error, { 409: 'Impossible de supprimer ce profil : il est lié à un entretien réservé.' }))
    }
  }

  // Le profil gardé dans le navigateur n'existe plus côté serveur
  if (student.error?.status === 404) {
    return (
      <EmptyState
        title="Ce profil n'existe plus"
        description="Il a peut-être été supprimé. Reconnectez-vous avec un autre compte."
        action={
          <Button
            onClick={() => {
              signOut()
              navigate('/connexion')
            }}
          >
            Se reconnecter
          </Button>
        }
      />
    )
  }

  return (
    <QueryState query={student} loadingRows={4}>
      {(data) => (
        <div className="grid gap-8 lg:grid-cols-[18rem_1fr]">
          <aside className="flex flex-col gap-4">
            <Card className="flex flex-col items-center p-6 text-center">
              <span className="flex size-20 items-center justify-center rounded-full bg-brand-600 font-display text-2xl font-semibold text-white" aria-hidden="true">
                {initials(fullName(data))}
              </span>
              <p className="mt-4 font-display text-xl font-semibold text-ink">{fullName(data)}</p>
              <p className="text-sm text-muted">
                {data.program} · {yearLabel(data.year)}
              </p>
              <dl className="mt-5 w-full border-t border-line pt-4 text-left text-sm">
                <dt className="text-muted">Numéro étudiant</dt>
                <dd className="tabular mb-3 font-medium text-ink">{data.studentId}</dd>
                <dt className="text-muted">Inscrit le</dt>
                <dd className="font-medium text-ink">{formatDate(data.createdAt)}</dd>
              </dl>
            </Card>
          </aside>

          <section>
            <PageHeader eyebrow="Mon profil" title="Mes informations" description="Elles sont reprises automatiquement dans vos candidatures." />
            {saved && (
              <div className="mb-5">
                <Alert tone="success">Vos informations ont été enregistrées.</Alert>
              </div>
            )}
            <Card className="p-6 sm:p-8">
              <StudentForm key={data.updatedAt} initialValues={{ ...data, year: String(data.year) }} submitLabel="Enregistrer" onSubmit={handleUpdate} />
            </Card>

            <Card className="mt-8 flex flex-col gap-4 border-brand-100 p-6 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="text-lg font-semibold text-ink">Supprimer mon profil</h2>
                <p className="text-sm text-muted">Votre profil ne sera plus visible. Cette action est définitive.</p>
                {deleteError && (
                  <div className="mt-3">
                    <Alert>{deleteError}</Alert>
                  </div>
                )}
              </div>
              <ConfirmButton
                variant="danger"
                title="Supprimer votre profil ?"
                description="Vous ne pourrez plus vous reconnecter avec ce profil, ni vous réinscrire avec le même email."
                confirmLabel="Supprimer"
                loading={deleteStudent.isPending}
                onConfirm={handleDelete}
              >
                Supprimer
              </ConfirmButton>
            </Card>
          </section>
        </div>
      )}
    </QueryState>
  )
}
