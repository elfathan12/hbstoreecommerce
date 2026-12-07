import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAuthStore } from '../stores/authStore'
import { PageLoading } from '../components/common/States'

export function ProtectedRoute() {
  const { profile, loading } = useAuthStore()
  const location = useLocation()
  if (loading) return <PageLoading />
  if (!profile) return <Navigate to="/login" replace state={{ from: location.pathname }} />
  return <Outlet />
}

export function AdminRoute() {
  const { profile, loading } = useAuthStore()
  const location = useLocation()
  if (loading) return <PageLoading />
  if (!profile) return <Navigate to="/login" replace state={{ from: location.pathname }} />
  if (profile.role !== 'admin') return <Navigate to="/account" replace />
  return <Outlet />
}

export function GuestRoute() {
  const { profile, loading } = useAuthStore()
  if (loading) return <PageLoading />
  if (profile) return <Navigate to={profile.role === 'admin' ? '/admin' : '/account'} replace />
  return <Outlet />
}
