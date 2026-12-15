import { Navigate, useLocation } from 'react-router'

function ProtectedRoute({ user, allowedRoles, children }) {
  const location = useLocation()

  if (!user) {
    return <Navigate to='/sign-in' state={{ from: location.pathname + location.search }} />
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return <Navigate to='/dashboard' />
  }

  return children
}

export default ProtectedRoute
