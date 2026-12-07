import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAuthStore } from '../stores/authStore'
import { PageLoading } from '../components/common/States'

export function ProtectedRoute() {
  const { profile, loading } = useAuthStore()
  const location = useLocation()
  if (loading) return <PageLoading />
  const from = `${location.pathname}${location.search || ''}`
  if (!profile) return <Navigate to="/login" replace state={{ ...location.state, from }} />
  return <Outlet />
}

export function AdminRoute() {
  const { profile, loading } = useAuthStore()
  const location = useLocation()
  if (loading) return <PageLoading />
  const from = `${location.pathname}${location.search || ''}`
  if (!profile) return <Navigate to="/login" replace state={{ ...location.state, from }} />
  if (profile.role !== 'admin') return <Navigate to="/account" replace />
  return <Outlet />
}

export function GuestRoute() {
  const { profile, loading } = useAuthStore()
  const location = useLocation()
  if (loading) return <PageLoading />
  if (profile) {
    const from = location.state?.from
    const buyNowItem = location.state?.buyNowItem
    const target = from || (profile.role === 'admin' ? '/admin' : '/account')
    return (
      <Navigate
        to={target}
        replace
        state={buyNowItem ? { mode: 'buy_now', buyNowItem } : undefined}
      />
    )
  }
  return <Outlet />
}
