import { Link } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'
import { ShieldX } from 'lucide-react'

export default function Unauthorized() {
  const { userProfile } = useAuth()

  return (
    <section className="min-h-screen flex items-center justify-center bg-gray-50 px-4">
      <div className="max-w-md w-full text-center">
        <div className="mx-auto w-24 h-24 bg-red-100 rounded-full flex items-center justify-center mb-6">
          <ShieldX className="w-12 h-12 text-red-600" />
        </div>

        <h1 className="text-3xl font-bold text-gray-900 mb-2">Acesso Negado</h1>
        <p className="text-gray-600 mb-6">
          Você não tem permissão para acessar esta página.
        </p>

        <div className="bg-white rounded-lg shadow p-6 mb-6">
          <h2 className="text-lg font-semibold mb-2">Seu Tipo de Conta</h2>
          <div className="flex items-center justify-center">
            <span className={`inline-flex px-3 py-1 text-sm font-semibold rounded-full ${
              userProfile?.accountType === 'admin' ? 'bg-red-100 text-red-800' :
              userProfile?.accountType === 'parceiro' ? 'bg-blue-100 text-blue-800' :
              'bg-green-100 text-green-800'
            }`}>
              {userProfile?.accountType === 'admin' ? 'Administrador' :
               userProfile?.accountType === 'parceiro' ? 'Parceiro' :
               'Cliente'}
            </span>
          </div>
        </div>

        <div className="space-y-3">
          {userProfile?.accountType === 'admin' && (
            <Link
              to="/painel"
              className="block w-full btn-login font-semibold px-4 py-2 rounded transition"
            >
              Ir para Painel Admin
            </Link>
          )}

          {userProfile?.accountType === 'parceiro' && (
            <Link
              to="/portal-parceiro"
              className="block w-full btn-login font-semibold px-4 py-2 rounded transition"
            >
              Ir para Portal Parceiro
            </Link>
          )}

          <Link
            to="/portal-cliente"
            className="block w-full bg-gray-200 text-gray-700 font-semibold px-4 py-2 rounded hover:bg-gray-300 transition"
          >
            Ir para Meu Perfil
          </Link>

          <Link
            to="/"
            className="block w-full bg-white border border-gray-300 text-gray-700 font-semibold px-4 py-2 rounded hover:bg-gray-50 transition"
          >
            Voltar ao Início
          </Link>
        </div>

        <p className="text-xs text-gray-500 mt-6">
          Se você acredita que deveria ter acesso a esta página, entre em contato com o administrador.
        </p>
      </div>
    </section>
  )
}