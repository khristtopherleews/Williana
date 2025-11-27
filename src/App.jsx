import { BrowserRouter, Routes, Route } from 'react-router-dom'
import { lazy, Suspense, useEffect } from 'react'
import Navbar from './components/Navbar'
import Footer from './components/Footer'
import ProtectedRoute from './components/ProtectedRoute'
import FirebaseConnectionStatus from './components/FirebaseConnectionStatus'
import { AuthProvider } from './hooks/useAuth'
import { requestPermission } from './firebase/messaging'

const Home = lazy(() => import('./pages/Home'))
const Login = lazy(() => import('./pages/Login'))
const CriarConta = lazy(() => import('./pages/CriarConta'))
const Kits = lazy(() => import('./pages/Kits'))
const Painel = lazy(() => import('./pages/Painel'))
const PortalCliente = lazy(() => import('./pages/PortalCliente'))
const KitDetail = lazy(() => import('./pages/KitDetail'))
const UserManagement = lazy(() => import('./pages/UserManagement'))
const PartnerPortal = lazy(() => import('./pages/PartnerPortal'))
const Unauthorized = lazy(() => import('./pages/Unauthorized'))

export default function App() {
  useEffect(() => {
    // Solicitar permissão para notificações push
    requestPermission()
  }, [])

  return (
    <AuthProvider>
      <BrowserRouter>
        <div className="min-h-full flex flex-col text-midnight app-root min-h-fallback">
          <FirebaseConnectionStatus />
          <Navbar />
          <main className="flex-1">
            <Suspense fallback={<div className="flex justify-center items-center h-64"><div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500"></div></div>}>
              <Routes>
                <Route path="/" element={<Home />} />
                <Route path="/login" element={<Login />} />
                <Route path="/criar-conta" element={<CriarConta />} />
                <Route path="/kits" element={<Kits />} />
                <Route path="/kits/:id" element={<KitDetail />} />
                <Route path="/painel" element={<ProtectedRoute requiredPermission="admin"><Painel /></ProtectedRoute>} />
                <Route path="/portal-cliente" element={<ProtectedRoute><PortalCliente /></ProtectedRoute>} />
                <Route path="/gerenciar-usuarios" element={<ProtectedRoute requiredPermission="admin"><UserManagement /></ProtectedRoute>} />
                <Route path="/portal-parceiro" element={<ProtectedRoute requiredPermission="partner"><PartnerPortal /></ProtectedRoute>} />
                <Route path="/unauthorized" element={<Unauthorized />} />
              </Routes>
            </Suspense>
          </main>
          <Footer />
        </div>
      </BrowserRouter>
    </AuthProvider>
  )
}
