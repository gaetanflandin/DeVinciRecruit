import PropTypes from 'prop-types'
import { Link, useSearchParams } from 'react-router-dom'
import Badge from '../components/ui/Badge'
import Button from '../components/ui/Button'
import { TextField } from '../components/ui/Fields'
import PageHeader from '../components/ui/PageHeader'
import { EmptyState, QueryState } from '../components/ui/States'
import AssociationLogo from '../features/associations/AssociationLogo'
import { useAssociations } from '../features/associations/hooks'
import { useForms } from '../features/forms/hooks'
import { formStatus } from '../features/forms/status'
import { cx } from '../lib/format'

const normalize = (text) =>
  text
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()

function AssociationCard({ association, openForms }) {
  return (
    <li>
      <Link
        to={`/associations/${association.id}`}
        className="group flex h-full flex-col gap-4 rounded-2xl border border-line bg-surface p-5 transition hover:-translate-y-0.5 hover:border-brand-600 hover:shadow-lg hover:shadow-brand-600/5"
      >
        <div className="flex items-start justify-between gap-3">
          <AssociationLogo association={association} />
          {openForms > 0 && (
            <Badge tone="success">
              {openForms} campagne{openForms > 1 ? 's' : ''} ouverte{openForms > 1 ? 's' : ''}
            </Badge>
          )}
        </div>
        <div className="flex-1">
          <h2 className="text-xl font-semibold text-ink group-hover:text-brand-700">{association.name}</h2>
          <p className="mt-1 line-clamp-3 text-sm text-muted">{association.description}</p>
        </div>
        <Badge tone="brand" className="self-start">
          {association.category}
        </Badge>
      </Link>
    </li>
  )
}

AssociationCard.propTypes = {
  association: PropTypes.shape({
    id: PropTypes.number.isRequired,
    name: PropTypes.string.isRequired,
    description: PropTypes.string,
    category: PropTypes.string,
    logoUrl: PropTypes.string,
  }).isRequired,
  openForms: PropTypes.number.isRequired,
}

export default function AssociationsPage() {
  const associations = useAssociations()
  const forms = useForms()
  const [params, setParams] = useSearchParams()
  const search = params.get('q') ?? ''
  const category = params.get('categorie') ?? ''

  // Met à jour un filtre dans l'URL (lien partageable, bouton Retour fonctionnel)
  function setFilter(key, value) {
    const next = new URLSearchParams(params)
    if (value) next.set(key, value)
    else next.delete(key)
    setParams(next, { replace: true })
  }

  // Nombre de formulaires ouverts par association (si les formulaires ont pu être chargés)
  const openFormsByAssociation = {}
  for (const form of forms.data ?? []) {
    if (formStatus(form) === 'open') openFormsByAssociation[form.associationId] = (openFormsByAssociation[form.associationId] ?? 0) + 1
  }

  return (
    <div>
      <PageHeader eyebrow="Catalogue" title="Les associations" description="Découvrez les associations du Pôle Léonard de Vinci et leurs campagnes de recrutement." />

      <QueryState
        query={associations}
        loadingRows={4}
        isEmpty={(list) => list.length === 0}
        empty={<EmptyState title="Aucune association pour l'instant" description="Les associations apparaîtront ici dès qu'elles seront enregistrées." />}
      >
        {(list) => {
          const categories = [...new Set(list.map((association) => association.category))].sort((a, b) => a.localeCompare(b, 'fr'))
          const query = normalize(search.trim())
          const filtered = list.filter(
            (association) =>
              (!category || association.category === category) &&
              (!query || normalize(`${association.name} ${association.description} ${association.category}`).includes(query)),
          )

          return (
            <div className="flex flex-col gap-6">
              <div className="flex flex-col gap-4">
                <TextField
                  label="Rechercher une association"
                  type="search"
                  placeholder="Robotique, finance, musique…"
                  value={search}
                  onChange={(event) => setFilter('q', event.target.value)}
                  className="max-w-md"
                />
                <div role="group" aria-label="Filtrer par catégorie" className="flex flex-wrap gap-2">
                  {['', ...categories].map((value) => {
                    const active = category === value
                    return (
                      <button
                        key={value || 'all'}
                        type="button"
                        aria-pressed={active}
                        onClick={() => setFilter('categorie', value)}
                        className={cx(
                          'rounded-full border px-3.5 py-1.5 text-sm font-medium transition-colors',
                          active ? 'border-brand-600 bg-brand-600 text-white' : 'border-line-strong bg-surface text-ink hover:border-ink',
                        )}
                      >
                        {value || 'Toutes'}
                      </button>
                    )
                  })}
                </div>
              </div>

              <p className="text-sm text-muted" aria-live="polite">
                {filtered.length} association{filtered.length > 1 ? 's' : ''}
              </p>

              {filtered.length === 0 ? (
                <EmptyState
                  title="Aucune association ne correspond"
                  description="Essayez un autre mot-clé ou une autre catégorie."
                  action={
                    <Button variant="secondary" onClick={() => setParams({}, { replace: true })}>
                      Réinitialiser les filtres
                    </Button>
                  }
                />
              ) : (
                <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {filtered.map((association) => (
                    <AssociationCard key={association.id} association={association} openForms={openFormsByAssociation[association.id] ?? 0} />
                  ))}
                </ul>
              )}
            </div>
          )
        }}
      </QueryState>
    </div>
  )
}
