import { useEffect } from 'react'
import AppRoutes from './routes/AppRoutes'
import { useAuthStore } from './stores/authStore'
import { useSettingsStore } from './stores/settingsStore'
import ScrollToTop from './components/common/ScrollToTop'
import ToastHost from './components/common/ToastHost'

export default function App() {
  const initAuth = useAuthStore((s) => s.init)
  const loadSettings = useSettingsStore((s) => s.load)

  useEffect(() => {
    initAuth()
    loadSettings()
  }, [initAuth, loadSettings])

  return (
    <>
      <ScrollToTop />
      <AppRoutes />
      <ToastHost />
    </>
  )
}
