import PropTypes from 'prop-types'
import { useState } from 'react'
import { useLocation } from 'react-router-dom'
import Badge from '../../components/ui/Badge'
import Button from '../../components/ui/Button'
import Card from '../../components/ui/Card'
import ConfirmButton from '../../components/ui/ConfirmButton'
import PageHeader from '../../components/ui/PageHeader'
import { Alert, EmptyState, QueryState } from '../../components/ui/States'
import AssociationLogo from '../../features/associations/AssociationLogo'
import { useAssociations, useDeleteAssociation } from '../../features/associations/hooks'
import { errorMessage } from '../../lib/errors'

const DELETE_MESSAGES = {
  404: 'Cette association a déjà été supprimée.',
  409: 'Cette association a encore des formulaires, des candidatures ou des créneaux : elle ne peut pas être supprimée.',
}

function AssociationRow({ association, onDeleted }) {
  const deleteAssociation = useDeleteAssociation()
  const [error, setError] = useState(null)

  async function handleDelete() {
    setError(null)
    try {
      await deleteAssociation.mutateAsync(association.id)
      onDeleted(association.name)
    } catch (err) {
      setError(errorMessage(err, DELETE_MESSAGES))
    }
  }

  return (
    <li className="flex flex-col gap-3 px-5 py-4">
      <div className="flex flex-wrap items-center gap-4">
        <AssociationLogo association={association} size="sm" />
        <div className="min-w-0 flex-1">
          <p className="truncate font-medium text-ink">{association.name}</p>
          <Badge className="mt-1">{association.category}</Badge>
        </div>
        <div className="flex gap-2">
          <Button to={`/associations/${association.id}`} variant="ghost" size="sm">
            Voir la fiche
          </Button>
          <Button to={`/admin/associations/${association.id}`} variant="secondary" size="sm">
            Modifier
          </Button>
          <ConfirmButton
            variant="danger"
            size="sm"
            title={`Supprimer ${association.name} ?`}
            description="La fiche disparaîtra du catalogue. Cette action est définitive."
            confirmLabel="Supprimer"
            loading={deleteAssociation.isPending}
            onConfirm={handleDelete}
          >
            Supprimer
          </ConfirmButton>
        </div>
      </div>
      {error && <Alert>{error}</Alert>}
    </li>
  )
}

AssociationRow.propTypes = {
  association: PropTypes.shape({ id: PropTypes.number.isRequired, name: PropTypes.string.isRequired, category: PropTypes.string }).isRequired,
  onDeleted: PropTypes.func.isRequired,
}

export default function AdminAssociationsPage() {
  const associations = useAssociations()
  const location = useLocation()
  const [deleted, setDeleted] = useState(null)
  const notice = deleted ? `${deleted} a été supprimée.` : location.state?.message

  return (
    <div>
      <PageHeader
        eyebrow="Administration"
        title="Associations"
        description="Créez, modifiez ou retirez les associations présentes sur la plateforme."
        actions={<Button to="/admin/associations/nouvelle">Nouvelle association</Button>}
      />

      {notice && (
        <div className="mb-6">
          <Alert tone="success">{notice}</Alert>
        </div>
      )}

      <QueryState
        query={associations}
        isEmpty={(list) => list.length === 0}
        empty={<EmptyState title="Aucune association" description="Créez la première association de la plateforme." action={<Button to="/admin/associations/nouvelle">Nouvelle association</Button>} />}
      >
        {(list) => (
          <Card as="ul" className="divide-y divide-line">
            {list.map((association) => (
              <AssociationRow key={association.id} association={association} onDeleted={setDeleted} />
            ))}
          </Card>
        )}
      </QueryState>
    </div>
  )
}
