import { useNavigate, useParams } from 'react-router-dom'
import Button from '../../components/ui/Button'
import PageHeader from '../../components/ui/PageHeader'
import { EmptyState, QueryState } from '../../components/ui/States'
import AssociationForm from '../../features/associations/AssociationForm'
import BoardMembers from '../../features/associations/BoardMembers'
import { useAssociation, useCreateAssociation, useUpdateAssociation } from '../../features/associations/hooks'

const API_MESSAGES = { 404: "Cette association n'existe plus." }

/** Création (`/admin/associations/nouvelle`) ou modification (`/admin/associations/:id`) d'une association. */
export default function AdminAssociationEditPage() {
  const { id } = useParams()
  const isNew = id === undefined
  const navigate = useNavigate()
  const association = useAssociation(id)
  const createAssociation = useCreateAssociation()
  const updateAssociation = useUpdateAssociation(id)

  async function handleSubmit(payload) {
    const saved = isNew ? await createAssociation.mutateAsync(payload) : await updateAssociation.mutateAsync(payload)
    navigate('/admin/associations', {
      state: { message: isNew ? `${saved.name} a été créée. Ouvrez sa fiche (« Modifier ») pour nommer sa présidence.` : `${saved.name} a été mise à jour.` },
    })
  }

  const back = (
    <Button to="/admin/associations" variant="ghost">
      ← Toutes les associations
    </Button>
  )

  if (isNew) {
    return (
      <div>
        <PageHeader eyebrow="Administration" title="Nouvelle association" actions={back} />
        <AssociationForm submitLabel="Créer l'association" onSubmit={handleSubmit} apiMessages={API_MESSAGES} />
      </div>
    )
  }

  if (association.error?.status === 404) {
    return <EmptyState title="Association introuvable" description="Elle a peut-être été supprimée." action={back} className="mx-auto max-w-xl" />
  }

  return (
    <div>
      <PageHeader eyebrow="Administration" title="Modifier l'association" description={association.data?.name} documentTitle="Modifier l'association" actions={back} />
      <QueryState query={association} loadingRows={4}>
        {(data) => (
          <div className="flex flex-col gap-12">
            <AssociationForm initialValues={data} submitLabel="Enregistrer" onSubmit={handleSubmit} apiMessages={API_MESSAGES} />
            <section aria-labelledby="bureau" className="max-w-3xl">
              <h2 id="bureau" className="mb-1 text-2xl font-semibold text-ink">
                Bureau
              </h2>
              <p className="mb-4 text-sm text-muted">Comptes autorisés à gérer cette association. Nommez une présidence pour qu&apos;elle ajoute ensuite son bureau.</p>
              <BoardMembers associationId={data.id} canManage canAppointPresident />
            </section>
          </div>
        )}
      </QueryState>
    </div>
  )
}
