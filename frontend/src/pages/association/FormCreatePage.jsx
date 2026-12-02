import { useNavigate } from 'react-router-dom'
import PageHeader from '../../components/ui/PageHeader'
import FormEditor from '../../features/forms/FormEditor'
import { useCreateForm } from '../../features/forms/hooks'
import { FORM_TEMPLATES } from '../../features/forms/templates'
import useSession from '../../features/session/useSession'

export default function FormCreatePage() {
  const { session } = useSession()
  const createForm = useCreateForm()
  const navigate = useNavigate()

  async function handleSubmit(form) {
    await createForm.mutateAsync({ ...form, associationId: session.associationId })
    navigate('/asso/formulaires')
  }

  return (
    <div>
      <PageHeader eyebrow={session.associationName} title="Nouveau formulaire" description="Définissez la période de candidature et les questions à poser aux étudiants." />
      <FormEditor submitLabel="Publier le formulaire" onSubmit={handleSubmit} templates={FORM_TEMPLATES} />
    </div>
  )
}
