import PropTypes from 'prop-types'
import { Link, Navigate } from 'react-router-dom'
import { useAssociations } from '../features/associations/hooks'
import useSession from '../features/session/useSession'

const STEPS = [
  { number: '01', title: 'Découvrir', text: 'Parcourez les associations, leurs activités et leurs campagnes de recrutement.' },
  { number: '02', title: 'Candidater', text: 'Remplissez le formulaire de l’association et suivez le statut de votre candidature.' },
  { number: '03', title: 'Passer l’entretien', text: 'Réservez un créneau, retrouvez la salle et l’horaire, puis attendez la décision.' },
]

function RoleCard({ to, eyebrow, title, text }) {
  return (
    <Link
      to={to}
      className="group flex flex-col justify-between gap-6 rounded-2xl border border-line bg-surface p-6 transition hover:-translate-y-0.5 hover:border-brand-600 hover:shadow-lg hover:shadow-brand-600/5"
    >
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-brand-600">{eyebrow}</p>
        <h2 className="mt-2 text-2xl font-semibold text-ink">{title}</h2>
        <p className="mt-2 text-sm text-muted">{text}</p>
      </div>
      <span className="text-sm font-medium text-brand-600 group-hover:text-brand-700">
        Continuer <span aria-hidden="true">→</span>
      </span>
    </Link>
  )
}

RoleCard.propTypes = {
  to: PropTypes.string.isRequired,
  eyebrow: PropTypes.string.isRequired,
  title: PropTypes.string.isRequired,
  text: PropTypes.string.isRequired,
}

// Chiffres réels tirés de l'API (aucune donnée en dur)
function LiveStats() {
  const associations = useAssociations()
  if (!associations.isSuccess) return null
  const categories = new Set(associations.data.map((association) => association.category)).size

  return (
    <dl className="mt-10 flex gap-10">
      <div>
        <dt className="text-xs uppercase tracking-wide text-muted">Associations</dt>
        <dd className="tabular font-display text-4xl font-semibold text-ink">{associations.data.length}</dd>
      </div>
      <div>
        <dt className="text-xs uppercase tracking-wide text-muted">Catégories</dt>
        <dd className="tabular font-display text-4xl font-semibold text-ink">{categories}</dd>
      </div>
    </dl>
  )
}

export default function HomePage() {
  const { session } = useSession()

  // Déjà identifié : on va directement dans son espace
  if (session?.role === 'student') return <Navigate to="/etudiant" replace />
  if (session?.role === 'association') return <Navigate to="/asso" replace />
  if (session?.role === 'admin') return <Navigate to="/admin" replace />

  return (
    <div className="flex flex-col gap-16">
      <section className="grid gap-10 lg:grid-cols-[1.2fr_1fr] lg:items-end">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-brand-600">Pôle Léonard de Vinci · Recrutement associatif</p>
          <h1 className="mt-4 text-5xl font-semibold leading-[1.05] text-ink sm:text-6xl">
            Trouvez <em className="text-brand-600">votre</em> association.
            <br />
            Candidatez en quelques minutes.
          </h1>
          <p className="mt-6 max-w-xl text-lg text-muted">
            Toutes les associations, leurs formulaires et leurs entretiens au même endroit — pour les étudiants comme pour les bureaux.
          </p>
          <Link to="/associations" className="mt-6 inline-flex items-center gap-1 font-medium text-brand-600 underline-offset-4 hover:text-brand-700 hover:underline">
            Parcourir les associations <span aria-hidden="true">→</span>
          </Link>
          <LiveStats />
        </div>

        <div className="grid gap-4">
          <RoleCard to="/inscription" eyebrow="Étudiant" title="Je veux rejoindre une asso" text="Créez votre compte avec votre email de l'école, candidatez et réservez vos entretiens." />
          <RoleCard
            to="/inscription/association"
            eyebrow="Association"
            title="Je recrute pour mon asso"
            text="Inscrivez votre association, publiez vos formulaires, organisez les entretiens et décidez."
          />
          <p className="text-center text-sm text-muted">
            Déjà un compte ?{' '}
            <Link to="/connexion" className="font-medium text-brand-600 underline-offset-4 hover:underline">
              Se connecter
            </Link>
          </p>
        </div>
      </section>

      <section aria-labelledby="etapes" className="border-t border-line pt-10">
        <h2 id="etapes" className="sr-only">
          Comment ça marche
        </h2>
        <ol className="grid gap-8 sm:grid-cols-3">
          {STEPS.map((step) => (
            <li key={step.number}>
              <p className="tabular font-display text-3xl font-semibold text-brand-600">{step.number}</p>
              <h3 className="mt-2 text-xl font-semibold text-ink">{step.title}</h3>
              <p className="mt-1 text-sm text-muted">{step.text}</p>
            </li>
          ))}
        </ol>
      </section>
    </div>
  )
}
