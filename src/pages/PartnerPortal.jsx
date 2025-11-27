import { useState, useEffect, useCallback } from 'react'
import { useAuth } from '../hooks/useAuth'
import { getPartnerReferrals } from '../firebase/partners'

export default function PartnerPortal() {
  const { userProfile } = useAuth()
  const [referrals, setReferrals] = useState([])
  const [loading, setLoading] = useState(true)
  const [stats, setStats] = useState({
    totalReferrals: 0,
    activeReferrals: 0,
    totalCommission: 0
  })

  const loadPartnerData = useCallback(async () => {
    try {
      setLoading(true)

      // Buscar indicações do parceiro
      const partnerReferrals = await getPartnerReferrals(userProfile.uid)
      setReferrals(partnerReferrals)

      // Calcular estatísticas
      const totalReferrals = partnerReferrals.length
      const activeReferrals = partnerReferrals.filter(ref => ref.status === 'active').length
      const totalCommission = partnerReferrals.reduce((sum, ref) => sum + (ref.commission || 0), 0)

      setStats({
        totalReferrals,
        activeReferrals,
        totalCommission
      })

    } catch (error) {
      console.error('Erro ao carregar dados do parceiro:', error)
    } finally {
      setLoading(false)
    }
  }, [userProfile.uid])

  useEffect(() => {
    loadPartnerData()
  }, [loadPartnerData])

  const formatCurrency = (value) => {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL'
    }).format(value)
  }

  const formatDate = (date) => {
    if (!date) return 'N/A'
    return date.toDate?.() ? date.toDate().toLocaleDateString('pt-BR') : 'N/A'
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
          <p className="text-gray-600">Carregando dados do parceiro...</p>
        </div>
      </div>
    )
  }

  return (
    <section className="mx-auto max-w-6xl px-4 py-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold mb-2">Portal do Parceiro</h1>
        <p className="text-gray-600">Acompanhe suas indicações e comissões</p>
      </div>

      {/* Cards de estatísticas */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center">
            <div className="flex-shrink-0">
              <div className="w-8 h-8 bg-blue-500 rounded-full flex items-center justify-center">
                <span className="text-white font-semibold text-sm">I</span>
              </div>
            </div>
            <div className="ml-4">
              <h3 className="text-lg font-medium text-gray-900">Total de Indicações</h3>
              <p className="text-2xl font-bold text-blue-600">{stats.totalReferrals}</p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center">
            <div className="flex-shrink-0">
              <div className="w-8 h-8 bg-green-500 rounded-full flex items-center justify-center">
                <span className="text-white font-semibold text-sm">A</span>
              </div>
            </div>
            <div className="ml-4">
              <h3 className="text-lg font-medium text-gray-900">Indicações Ativas</h3>
              <p className="text-2xl font-bold text-green-600">{stats.activeReferrals}</p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center">
            <div className="flex-shrink-0">
              <div className="w-8 h-8 bg-yellow-500 rounded-full flex items-center justify-center">
                <span className="text-white font-semibold text-sm">R$</span>
              </div>
            </div>
            <div className="ml-4">
              <h3 className="text-lg font-medium text-gray-900">Comissões Recebidas</h3>
              <p className="text-2xl font-bold text-yellow-600">{formatCurrency(stats.totalCommission)}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Tabela de indicações */}
      <div className="bg-white rounded-lg shadow overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-200">
          <h2 className="text-lg font-medium text-gray-900">Minhas Indicações</h2>
        </div>

        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Cliente
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Status
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Data da Indicação
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Comissão
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {referrals.map((referral) => (
                <tr key={referral.id}>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm text-gray-900">
                      {/* Não mostrar dados do cliente para proteger privacidade */}
                      Cliente Indicação #{referral.id.slice(-6)}
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                      referral.status === 'active' ? 'bg-green-100 text-green-800' :
                      referral.status === 'pending' ? 'bg-yellow-100 text-yellow-800' :
                      'bg-gray-100 text-gray-800'
                    }`}>
                      {referral.status === 'active' ? 'Ativa' :
                       referral.status === 'pending' ? 'Pendente' :
                       'Inativa'}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    {formatDate(referral.createdAt)}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                    {formatCurrency(referral.commission || 0)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {referrals.length === 0 && (
          <div className="text-center py-8 text-gray-500">
            <p>Você ainda não possui indicações.</p>
            <p className="text-sm mt-2">Compartilhe seu código de parceiro para começar a ganhar comissões!</p>
          </div>
        )}
      </div>

      {/* Informações do parceiro */}
      <div className="mt-8 bg-blue-50 rounded-lg p-6">
        <h3 className="text-lg font-medium text-blue-900 mb-2">Seu Código de Parceiro</h3>
        <p className="text-blue-700 mb-4">
          Compartilhe este código com potenciais clientes para receber comissões por cada locação realizada:
        </p>
        <div className="bg-white rounded border p-3 font-mono text-center text-lg font-bold text-blue-600">
          {userProfile.partnerCode || 'Código não disponível'}
        </div>
        <p className="text-sm text-blue-600 mt-2">
          * Os dados dos clientes são protegidos por privacidade. Você só verá estatísticas gerais e comissões.
        </p>
      </div>
    </section>
  )
}