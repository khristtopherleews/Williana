import { useEffect, useState } from 'react'
import { db } from '../firebase'
import { onSnapshot, doc } from 'firebase/firestore'
import { WifiOff, Wifi } from 'lucide-react'

/**
 * Componente que monitora status de conectividade do Firebase
 * e exibe aviso quando offline
 */
export default function FirebaseConnectionStatus() {
  const [isOnline, setIsOnline] = useState(true)
  const [showBanner, setShowBanner] = useState(false)

  useEffect(() => {
    // Monitorar conectividade via documento dummy
    const dummyDocRef = doc(db, '.info/connected')
    
    const unsubscribe = onSnapshot(
      dummyDocRef,
      () => {
        // Se chegou aqui, estamos online
        setIsOnline(true)
        if (!isOnline) {
          setShowBanner(true)
          setTimeout(() => setShowBanner(false), 3000) // Auto-hide após 3s
        }
      },
      (error) => {
        // Erro ao ouvir = offline
        if (error.code === 'unavailable') {
          setIsOnline(false)
          setShowBanner(true)
        }
      }
    )

    // Também monitorar navigator.onLine
    const handleOnline = () => {
      setIsOnline(true)
      setShowBanner(true)
      setTimeout(() => setShowBanner(false), 3000)
    }
    
    const handleOffline = () => {
      setIsOnline(false)
      setShowBanner(true)
    }

    window.addEventListener('online', handleOnline)
    window.addEventListener('offline', handleOffline)

    return () => {
      unsubscribe()
      window.removeEventListener('online', handleOnline)
      window.removeEventListener('offline', handleOffline)
    }
  }, [isOnline])

  if (!showBanner) return null

  return (
    <div
      className={`fixed top-4 left-1/2 transform -translate-x-1/2 z-50 px-6 py-3 rounded-lg shadow-lg flex items-center gap-3 animate-slide-down ${
        isOnline
          ? 'bg-green-500 text-white'
          : 'bg-yellow-500 text-midnight'
      }`}
      role="alert"
      aria-live="polite"
    >
      {isOnline ? (
        <>
          <Wifi size={20} />
          <span className="font-medium">Conexão restaurada</span>
        </>
      ) : (
        <>
          <WifiOff size={20} />
          <span className="font-medium">Sem conexão com o servidor</span>
        </>
      )}
      <button
        onClick={() => setShowBanner(false)}
        className="ml-2 hover:opacity-75"
        aria-label="Fechar aviso"
      >
        ✕
      </button>
    </div>
  )
}
