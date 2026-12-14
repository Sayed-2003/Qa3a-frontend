import { Navigate } from 'react-router'

function ProtectedRoute({ user, allowedRoles, children }) {
  if (!user) {
    return <Navigate to='/sign-in' />
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return <Navigate to='/dashboard' />
  }

  return children
}

export default ProtectedRoute
