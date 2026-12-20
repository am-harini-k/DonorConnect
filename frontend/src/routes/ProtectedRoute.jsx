import { useEffect } from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '../features/auth/components/AuthContext'

export default function ProtectedRoute({
  children,
  requireApprovedStaff = false,
  onAccessDeniedNotice,
}) {
  const { authLoading, isSignedIn, user, staffContext, isApprovedStaff } = useAuth()
  const location = useLocation()

  const needsSignIn = !authLoading && (!isSignedIn || !user)
  const deniedStaffAccess =
    !authLoading && isSignedIn && user && requireApprovedStaff && !isApprovedStaff

  useEffect(() => {
    if (!deniedStaffAccess || !onAccessDeniedNotice) return

    const status = staffContext?.approval_status
    if (status === 'pending_approval' || status === 'invited') {
      onAccessDeniedNotice('Your hospital staff account is pending approval.')
    } else if (status === 'rejected') {
      onAccessDeniedNotice('Your hospital staff membership was rejected.')
    } else if (status === 'suspended') {
      onAccessDeniedNotice('Your hospital staff membership has been suspended.')
    } else {
      onAccessDeniedNotice('Approved hospital staff access is required for the hospital portal.')
    }
  }, [deniedStaffAccess, onAccessDeniedNotice, staffContext])

  if (authLoading) {
    return (
      <div className="flex min-h-[40vh] items-center justify-center bg-white text-[15px] font-medium text-muted">
        Verifying session…
      </div>
    )
  }

  if (needsSignIn) {
    const target = requireApprovedStaff ? '/staff-sign-in' : '/sign-in'
    return (
      <Navigate
        to={target}
        replace
        state={{ from: location.pathname + location.search }}
      />
    )
  }

  if (deniedStaffAccess) {
    const fallback = user?.role === 'member' ? '/dashboard' : '/staff-sign-in'
    return <Navigate to={fallback} replace />
  }

  return children
}
