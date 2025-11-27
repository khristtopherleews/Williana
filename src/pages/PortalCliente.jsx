import { useEffect, useState, useCallback } from 'react'
import { useAuth } from '../hooks/useAuth'
import { getRentalsByUser } from '../firebase/rentals'
import { Calendar, Package, Clock, CheckCircle, XCircle } from 'lucide-react'

export default function PortalCliente() {
  const { user, loading: authLoading } = useAuth()
  const [rentals, setRentals] = useState([])
  const [loading, setLoading] = useState(true)

  const loadRentals = useCallback(async () => {
    if (!user) return
    try {
      setLoading(true)
      const userRentals = await getRentalsByUser(user.uid)
      setRentals(userRentals)
    } catch (error) {
      console.error('Erro ao carregar locações:', error)
    } finally {
      setLoading(false)
    }
  }, [user])

  useEffect(() => {
    if (user) {
      loadRentals()
    }
  }, [user, loadRentals])

  // Mostrar loading se não há usuário ou se está carregando dados
  if (!user) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
          <p className="text-gray-600">Carregando...</p>
        </div>
      </div>
    )
  }

  const getStatusIcon = (status) => {
    switch (status) {
      case 'pending':
        return <Clock className="w-5 h-5 text-yellow-500" />
      case 'confirmed':
        return <CheckCircle className="w-5 h-5 text-green-500" />
      case 'cancelled':
        return <XCircle className="w-5 h-5 text-red-500" />
      default:
        return <Clock className="w-5 h-5 text-gray-500" />
    }
  }

  const getStatusText = (status) => {
    switch (status) {
      case 'pending':
        return 'Pendente'
      case 'confirmed':
        return 'Confirmado'
      case 'cancelled':
        return 'Cancelado'
      default:
        return 'Desconhecido'
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500"></div>
      </div>
    )
  }

  return (
    <div className="max-w-6xl mx-auto px-4 py-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">Portal do Cliente</h1>
        <p className="text-gray-600">Acompanhe suas locações e histórico de pedidos</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        <div className="bg-white p-6 rounded-lg shadow-sm border">
          <div className="flex items-center">
            <Package className="w-8 h-8 text-blue-500 mr-3" />
            <div>
              <p className="text-2xl font-bold text-gray-900">{rentals.length}</p>
              <p className="text-gray-600">Total de Locações</p>
            </div>
          </div>
        </div>

        <div className="bg-white p-6 rounded-lg shadow-sm border">
          <div className="flex items-center">
            <CheckCircle className="w-8 h-8 text-green-500 mr-3" />
            <div>
              <p className="text-2xl font-bold text-gray-900">
                {rentals.filter(r => r.status === 'confirmed').length}
              </p>
              <p className="text-gray-600">Confirmadas</p>
            </div>
          </div>
        </div>

        <div className="bg-white p-6 rounded-lg shadow-sm border">
          <div className="flex items-center">
            <Clock className="w-8 h-8 text-yellow-500 mr-3" />
            <div>
              <p className="text-2xl font-bold text-gray-900">
                {rentals.filter(r => r.status === 'pending').length}
              </p>
              <p className="text-gray-600">Pendentes</p>
            </div>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-lg shadow-sm border">
        <div className="px-6 py-4 border-b">
          <h2 className="text-xl font-semibold text-gray-900">Minhas Locações</h2>
        </div>

        <div className="divide-y">
          {rentals.length === 0 ? (
            <div className="px-6 py-8 text-center text-gray-500">
              <Package className="w-12 h-12 mx-auto mb-4 text-gray-300" />
              <p>Você ainda não fez nenhuma locação</p>
            </div>
          ) : (
            rentals.map((rental) => (
              <div key={rental.id} className="px-6 py-4 hover:bg-gray-50">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-4">
                    {getStatusIcon(rental.status)}
                    <div>
                      <p className="font-medium text-gray-900">
                        Locação #{rental.id.slice(-8)}
                      </p>
                      <p className="text-sm text-gray-600">
                        {new Date(rental.deliveryDate).toLocaleDateString('pt-BR')} - {new Date(rental.returnDate).toLocaleDateString('pt-BR')}
                      </p>
                    </div>
                  </div>

                  <div className="text-right">
                    <p className="font-medium text-gray-900">
                      R$ {rental.totalValue?.toFixed(2) || '0.00'}
                    </p>
                    <p className={`text-sm ${rental.status === 'confirmed' ? 'text-green-600' : rental.status === 'pending' ? 'text-yellow-600' : 'text-red-600'}`}>
                      {getStatusText(rental.status)}
                    </p>
                  </div>
                </div>

                {rental.message && (
                  <div className="mt-2 text-sm text-gray-600">
                    <p><strong>Mensagem:</strong> {rental.message}</p>
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  )
}