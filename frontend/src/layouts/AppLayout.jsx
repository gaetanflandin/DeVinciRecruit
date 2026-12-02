import PropTypes from 'prop-types'
import { useEffect, useRef } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import Button from '../components/ui/Button'
import useSession from '../features/session/useSession'
import { cx } from '../lib/format'

// Liens de navigation selon le rôle de la session
const NAV = {
  student: [
    { to: '/etudiant', label: 'Tableau de bord', end: true },
    { to: '/associations', label: 'Associations' },
    { to: '/etudiant/candidatures', label: 'Mes candidatures' },
    { to: '/etudiant/entretiens', label: 'Mes entretiens' },
    { to: '/etudiant/profil', label: 'Mon profil' },
  ],
  association: [
    { to: '/asso', label: 'Tableau de bord', end: true },
    { to: '/asso/candidatures', label: 'Candidatures' },
    { to: '/asso/entretiens', label: 'Entretiens' },
    { to: '/asso/formulaires', label: 'Formulaires' },
    { to: '/asso/bureau', label: 'Bureau' },
    { to: '/asso/profil', label: "Profil de l'asso" },
  ],
  admin: [
    { to: '/admin/associations', label: 'Associations' },
    { to: '/admin/etudiants', label: 'Étudiants' },
  ],
  visitor: [{ to: '/associations', label: 'Associations' }],
}

function Logo() {
  return (
    <Link to="/" className="group flex items-baseline gap-0.5 font-display text-xl font-semibold text-ink" aria-label="DeVinci Recruit, accueil">
      DeVinci
      <span className="text-brand-600 transition-colors group-hover:text-brand-700">Recruit</span>
      <span className="text-brand-600" aria-hidden="true">
        .
      </span>
    </Link>
  )
}

function SessionChip() {
  const { session, signOut } = useSession()
  const navigate = useNavigate()

  if (!session) {
    return (
      <Button to="/connexion" variant="secondary" size="sm">
        Se connecter
      </Button>
    )
  }

  const who = session.role === 'association' ? `${session.memberName} · ${session.associationName}` : session.name
  const role =
    session.role === 'student' ? 'Étudiant' : session.role === 'admin' ? 'Administration' : session.boardRole === 'president' ? 'Président' : 'Membre du bureau'

  return (
    <div className="flex shrink-0 items-center gap-3">
      <Link to="/compte" className="hidden rounded-lg px-2 py-1 text-right leading-tight hover:bg-brand-50 sm:block md:hidden lg:block" title="Mon compte">
        <span className="block text-sm font-medium text-ink">{who}</span>
        <span className="block text-xs text-muted">{role} · Mon compte</span>
      </Link>
      <Button to="/compte" variant="ghost" size="sm" className="sm:hidden md:inline-flex lg:hidden">
        Mon compte
      </Button>
      <Button
        variant="ghost"
        size="sm"
        onClick={() => {
          signOut()
          navigate('/')
        }}
      >
        Se déconnecter
      </Button>
    </div>
  )
}

function MainNav({ links, className }) {
  return (
    <nav aria-label="Navigation principale" className={cx('flex gap-1 overflow-x-auto', className)}>
      {links.map((link) => (
        <NavLink
          key={link.to}
          to={link.to}
          end={link.end}
          className={({ isActive }) =>
            cx(
              'whitespace-nowrap rounded-lg px-3 py-2 text-sm font-medium transition-colors',
              isActive ? 'bg-brand-50 text-brand-700' : 'text-muted hover:text-ink',
            )
          }
        >
          {link.label}
        </NavLink>
      ))}
    </nav>
  )
}

MainNav.propTypes = {
  links: PropTypes.arrayOf(
    PropTypes.shape({ to: PropTypes.string.isRequired, label: PropTypes.string.isRequired, end: PropTypes.bool }),
  ).isRequired,
  className: PropTypes.string,
}

/**
 * À chaque changement de page (chemin, pas les filtres dans l'URL) : retour en haut
 * et focus sur le contenu, pour que les lecteurs d'écran annoncent la nouvelle page.
 */
function useFocusOnNavigate(mainRef) {
  const { pathname } = useLocation()
  const firstRender = useRef(true)

  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false
      return
    }
    window.scrollTo(0, 0)
    mainRef.current?.focus({ preventScroll: true })
  }, [pathname, mainRef])
}

export default function AppLayout() {
  const { session } = useSession()
  const links = NAV[session?.role ?? 'visitor']
  const mainRef = useRef(null)
  useFocusOnNavigate(mainRef)

  return (
    <div className="flex min-h-svh flex-col">
      <a href="#contenu" className="sr-only z-50 rounded-lg bg-brand-600 px-4 py-2 text-white focus:not-sr-only focus:fixed focus:left-4 focus:top-4">
        Aller au contenu
      </a>

      <header className="sticky top-0 z-40 border-b border-line bg-paper/90 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
          <div className="flex min-w-0 items-center gap-8">
            <Logo />
            {links.length > 0 && <MainNav links={links} className="hidden md:flex" />}
          </div>
          <SessionChip />
        </div>
        {/* Sous md : les liens passent sur une 2e ligne, défilable horizontalement */}
        {links.length > 0 && (
          <div className="border-t border-line md:hidden">
            <MainNav links={links} className="mx-auto max-w-6xl px-2 py-1.5 sm:px-4" />
          </div>
        )}
      </header>

      <main id="contenu" ref={mainRef} tabIndex={-1} className="mx-auto w-full max-w-6xl flex-1 px-4 py-10 outline-none sm:px-6">
        <Outlet />
      </main>

      <footer className="border-t border-line">
        <div className="mx-auto flex max-w-6xl flex-col gap-1 px-4 py-6 text-xs text-muted sm:flex-row sm:justify-between sm:px-6">
          <p>DeVinci Recruit — le recrutement des associations du Pôle Léonard de Vinci.</p>
          <p>Projet étudiant MERN</p>
        </div>
      </footer>
    </div>
  )
}
