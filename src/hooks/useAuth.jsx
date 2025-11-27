import { useState, useEffect, createContext, useContext } from 'react'
import { auth, onAuthStateChanged } from '../firebase'
import { getUserProfile, createUserProfile, subscribeToUserProfile, hasPermission } from '../firebase/users'

const AuthContext = createContext()

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [userProfile, setUserProfile] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let unsubscribeProfile = null

    const unsubscribeAuth = onAuthStateChanged(auth, async (firebaseUser) => {
      setUser(firebaseUser)

      if (firebaseUser) {
        // Buscar ou criar perfil do usuário
        let profile = await getUserProfile(firebaseUser.uid)

        if (!profile) {
          // Criar perfil se não existir
          profile = await createUserProfile(firebaseUser.uid, {
            email: firebaseUser.email,
            displayName: firebaseUser.displayName || firebaseUser.email.split('@')[0]
          })
        }

        setUserProfile(profile)

        // Inscrever para mudanças no perfil
        unsubscribeProfile = subscribeToUserProfile(
          firebaseUser.uid,
          (updatedProfile) => {
            setUserProfile(updatedProfile)
          },
          (error) => {
            console.error('Erro ao ouvir mudanças no perfil:', error)
          }
        )
      } else {
        setUserProfile(null)
        if (unsubscribeProfile) {
          unsubscribeProfile()
          unsubscribeProfile = null
        }
      }

      setLoading(false)
    })

    return () => {
      unsubscribeAuth()
      if (unsubscribeProfile) {
        unsubscribeProfile()
      }
    }
  }, [])

  const checkPermission = (requiredPermission) => {
    return hasPermission(userProfile, requiredPermission)
  }

  const value = {
    user,
    userProfile,
    loading,
    checkPermission,
    isAdmin: userProfile?.accountType === 'admin',
    isPartner: userProfile?.accountType === 'parceiro',
    isClient: userProfile?.accountType === 'cliente'
  }

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth deve ser usado dentro de um AuthProvider')
  }
  return context
}