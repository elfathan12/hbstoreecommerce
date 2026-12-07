import { useRef } from 'react'
import { useLocation } from 'react-router-dom'
import Navbar from '../components/layout/Navbar'
import Footer from '../components/layout/Footer'
import AnimatedOutlet from '../components/common/AnimatedOutlet'
import { useScrollReveal } from '../hooks/useMotion'

export default function StoreLayout() {
  const mainRef = useRef(null)
  const { pathname } = useLocation()
  // Sub-halaman akun dianimasikan di AccountLayout agar sidebar akun tidak ikut bergerak.
  const transitionKey = pathname.startsWith('/account') ? '/account' : pathname
  useScrollReveal(mainRef)

  return (
    <div className="store-ambient min-h-screen flex flex-col">
      <Navbar />
      <main ref={mainRef} className="flex-1">
        <AnimatedOutlet transitionKey={transitionKey} scrollMode="top" />
      </main>
      <Footer />
    </div>
  )
}
