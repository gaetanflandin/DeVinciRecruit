import PropTypes from 'prop-types'
import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { HOME_BY_ROLE } from './auth'
import useSession from './useSession'

const ROLES = Object.keys(HOME_BY_ROLE)

/**
 * Garde de route : n'affiche la page que si l'utilisateur est connecté avec l'un des rôles demandés.
 * Sans session : page de connexion (puis retour ici). Avec un autre rôle : son propre espace.
 */
export default function RequireRole({ role }) {
  const { session } = useSession()
  const location = useLocation()
  const allowed = Array.isArray(role) ? role : [role]

  if (!session) return <Navigate to="/connexion" replace state={{ from: location.pathname }} />
  if (!allowed.includes(session.role)) return <Navigate to={HOME_BY_ROLE[session.role]} replace />

  return <Outlet />
}

RequireRole.propTypes = {
  role: PropTypes.oneOfType([PropTypes.oneOf(ROLES), PropTypes.arrayOf(PropTypes.oneOf(ROLES))]).isRequired,
}
