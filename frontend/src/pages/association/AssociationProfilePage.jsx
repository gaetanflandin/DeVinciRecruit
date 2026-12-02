import PageHeader from '../../components/ui/PageHeader'
import { QueryState } from '../../components/ui/States'
import AssociationForm from '../../features/associations/AssociationForm'
import { useAssociation, useUpdateAssociation } from '../../features/associations/hooks'
import useSession from '../../features/session/useSession'

export default function AssociationProfilePage() {
  const { session, updateSession } = useSession()
  const association = useAssociation(session.associationId)
  const updateAssociation = useUpdateAssociation(session.associationId)

  async function handleSubmit(payload) {
    const updated = await updateAssociation.mutateAsync(payload)
    // Le nom affiché dans l'en-tête vient de la session
    updateSession({ associationName: updated.name })
    return 'Le profil de l’association a été mis à jour.'
  }

  return (
    <div>
      <PageHeader eyebrow={session.associationName} title="Profil de l'association" description="Ces informations sont affichées sur votre fiche dans le catalogue." />
      <QueryState query={association} loadingRows={4}>
        {(data) => <AssociationForm initialValues={data} submitLabel="Enregistrer" onSubmit={handleSubmit} />}
      </QueryState>
    </div>
  )
}
