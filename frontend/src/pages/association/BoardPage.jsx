import PageHeader from '../../components/ui/PageHeader'
import BoardMembers from '../../features/associations/BoardMembers'
import useSession from '../../features/session/useSession'

export default function BoardPage() {
  const { session } = useSession()
  const isPresident = session.boardRole === 'president'

  return (
    <div className="max-w-3xl">
      <PageHeader
        eyebrow={session.associationName}
        title="Bureau"
        description={
          isPresident
            ? 'Créez un compte pour chaque membre du bureau : ils pourront gérer les formulaires, les candidatures et les entretiens.'
            : 'Les membres du bureau ayant accès à l’espace association. Seule la présidence peut en ajouter.'
        }
      />
      <BoardMembers associationId={session.associationId} canManage={isPresident} currentAccountId={session.accountId} />
    </div>
  )
}
