import { useState, useEffect, useCallback } from 'react'
import { useAuth } from '../hooks/useAuth'
import { getAllUsers, getUsersByType, changeAccountType, ACCOUNT_TYPES } from '../firebase/users'

export default function UserManagement() {
  const { userProfile } = useAuth()
  const [users, setUsers] = useState([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState('all')
  const [changingUser, setChangingUser] = useState(null)
  const [message, setMessage] = useState('')

  const loadUsers = useCallback(async () => {
    try {
      setLoading(true)
      let userList = []

      if (filter === 'all') {
        userList = await getAllUsers(userProfile.uid)
      } else {
        userList = await getUsersByType(filter, userProfile.uid)
      }

      setUsers(userList)
    } catch (error) {
      setMessage('Erro ao carregar usuários: ' + error.message)
    } finally {
      setLoading(false)
    }
  }, [filter, userProfile.uid])

  useEffect(() => {
    loadUsers()
  }, [loadUsers])

  const handleChangeAccountType = async (targetUid, newAccountType) => {
    try {
      setChangingUser(targetUid)
      await changeAccountType(targetUid, newAccountType, userProfile.uid)
      setMessage('Tipo de conta alterado com sucesso!')
      await loadUsers() // Recarregar lista
      setTimeout(() => setMessage(''), 3000)
    } catch (error) {
      setMessage('Erro ao alterar tipo de conta: ' + error.message)
    } finally {
      setChangingUser(null)
    }
  }

  const getAccountTypeLabel = (accountType) => {
    switch (accountType) {
      case ACCOUNT_TYPES.ADMIN:
        return 'Admin'
      case ACCOUNT_TYPES.PARCEIRO:
        return 'Parceiro'
      case ACCOUNT_TYPES.CLIENTE:
        return 'Cliente'
      default:
        return 'Desconhecido'
    }
  }

  const getAccountTypeColor = (accountType) => {
    switch (accountType) {
      case ACCOUNT_TYPES.ADMIN:
        return 'bg-red-100 text-red-800'
      case ACCOUNT_TYPES.PARCEIRO:
        return 'bg-blue-100 text-blue-800'
      case ACCOUNT_TYPES.CLIENTE:
        return 'bg-green-100 text-green-800'
      default:
        return 'bg-gray-100 text-gray-800'
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
          <p className="text-gray-600">Carregando usuários...</p>
        </div>
      </div>
    )
  }

  return (
    <section className="mx-auto max-w-6xl px-4 py-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold mb-2">Gerenciamento de Usuários</h1>
        <p className="text-gray-600">Gerencie tipos de conta e permissões dos usuários</p>
      </div>

      {/* Filtros */}
      <div className="mb-6">
        <div className="flex gap-2">
          <button
            onClick={() => setFilter('all')}
            className={`px-4 py-2 rounded ${filter === 'all' ? 'bg-primary text-white' : 'bg-gray-200 text-gray-700'}`}
          >
            Todos ({users.length})
          </button>
          <button
            onClick={() => setFilter(ACCOUNT_TYPES.ADMIN)}
            className={`px-4 py-2 rounded ${filter === ACCOUNT_TYPES.ADMIN ? 'bg-red-500 text-white' : 'bg-gray-200 text-gray-700'}`}
          >
            Admins
          </button>
          <button
            onClick={() => setFilter(ACCOUNT_TYPES.PARCEIRO)}
            className={`px-4 py-2 rounded ${filter === ACCOUNT_TYPES.PARCEIRO ? 'bg-blue-500 text-white' : 'bg-gray-200 text-gray-700'}`}
          >
            Parceiros
          </button>
          <button
            onClick={() => setFilter(ACCOUNT_TYPES.CLIENTE)}
            className={`px-4 py-2 rounded ${filter === ACCOUNT_TYPES.CLIENTE ? 'bg-green-500 text-white' : 'bg-gray-200 text-gray-700'}`}
          >
            Clientes
          </button>
        </div>
      </div>

      {/* Mensagem */}
      {message && (
        <div className={`mb-6 p-4 rounded ${message.includes('Erro') ? 'bg-red-100 text-red-700' : 'bg-green-100 text-green-700'}`}>
          {message}
        </div>
      )}

      {/* Tabela de usuários */}
      <div className="bg-white rounded-lg shadow overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Usuário
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Tipo de Conta
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Status
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Criado em
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Ações
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {users.map((user) => (
                <tr key={user.id}>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div>
                      <div className="text-sm font-medium text-gray-900">
                        {user.displayName || 'Nome não informado'}
                      </div>
                      <div className="text-sm text-gray-500">{user.email}</div>
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${getAccountTypeColor(user.accountType)}`}>
                      {getAccountTypeLabel(user.accountType)}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                      user.isActive ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                    }`}>
                      {user.isActive ? 'Ativo' : 'Inativo'}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    {user.createdAt?.toDate?.() ? user.createdAt.toDate().toLocaleDateString('pt-BR') : 'N/A'}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                    <div className="flex gap-2">
                      {user.accountType !== ACCOUNT_TYPES.ADMIN && (
                        <button
                          onClick={() => handleChangeAccountType(user.id, ACCOUNT_TYPES.ADMIN)}
                          disabled={changingUser === user.id}
                          className="text-red-600 hover:text-red-900 disabled:opacity-50"
                        >
                          {changingUser === user.id ? '...' : 'Tornar Admin'}
                        </button>
                      )}
                      {user.accountType !== ACCOUNT_TYPES.PARCEIRO && (
                        <button
                          onClick={() => handleChangeAccountType(user.id, ACCOUNT_TYPES.PARCEIRO)}
                          disabled={changingUser === user.id}
                          className="text-blue-600 hover:text-blue-900 disabled:opacity-50"
                        >
                          {changingUser === user.id ? '...' : 'Tornar Parceiro'}
                        </button>
                      )}
                      {user.accountType !== ACCOUNT_TYPES.CLIENTE && (
                        <button
                          onClick={() => handleChangeAccountType(user.id, ACCOUNT_TYPES.CLIENTE)}
                          disabled={changingUser === user.id}
                          className="text-green-600 hover:text-green-900 disabled:opacity-50"
                        >
                          {changingUser === user.id ? '...' : 'Tornar Cliente'}
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {users.length === 0 && (
          <div className="text-center py-8 text-gray-500">
            Nenhum usuário encontrado
          </div>
        )}
      </div>
    </section>
  )
}