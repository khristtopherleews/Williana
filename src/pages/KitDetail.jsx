import { useEffect, useState, useCallback } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { fetchKitById } from '../firebase/kits'
import { Calendar, ArrowLeft, Package, Star, CheckCircle } from 'lucide-react'

export default function KitDetail() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [kit, setKit] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  const loadKit = useCallback(async () => {
    if (!id) return
    try {
      const kitData = await fetchKitById(id)
      if (!kitData) {
        setError('Kit não encontrado')
        return
      }
      setKit(kitData)
    } catch (err) {
      console.error('Erro ao carregar kit:', err)
      setError('Erro ao carregar kit')
    } finally {
      setLoading(false)
    }
  }, [id])

  useEffect(() => {
    loadKit()
  }, [loadKit])

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500"></div>
      </div>
    )
  }

  if (error || !kit) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-gray-900 mb-4">Kit não encontrado</h1>
          <button
            onClick={() => navigate('/kits')}
            className="bg-blue-500 text-white px-4 py-2 rounded hover:bg-blue-600"
          >
            Voltar para Kits
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="max-w-4xl mx-auto px-4 py-8">
      {/* Header */}
      <div className="mb-6">
        <button
          onClick={() => navigate('/kits')}
          className="flex items-center text-blue-600 hover:text-blue-800 mb-4"
        >
          <ArrowLeft className="w-4 h-4 mr-2" />
          Voltar para Kits
        </button>

        <div className="flex items-start justify-between">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 mb-2">{kit.title}</h1>
            {kit.featured && (
              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-yellow-100 text-yellow-800">
                <Star className="w-3 h-3 mr-1" />
                Em Destaque
              </span>
            )}
          </div>
          <div className="text-right">
            <p className="text-3xl font-bold text-green-600">R$ {kit.price?.toFixed(2) || '0.00'}</p>
            <p className="text-sm text-gray-600">por diária</p>
          </div>
        </div>
      </div>

      {/* Imagens */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
        <div className="space-y-4">
          {kit.images && kit.images.length > 0 ? (
            kit.images.map((image, index) => (
              <img
                key={index}
                src={image}
                alt={`${kit.title} - imagem ${index + 1}`}
                className="w-full h-64 object-cover rounded-lg shadow-sm"
              />
            ))
          ) : (
            <div className="w-full h-64 bg-gray-200 rounded-lg flex items-center justify-center">
              <Package className="w-12 h-12 text-gray-400" />
            </div>
          )}
        </div>

        {/* Informações */}
        <div className="space-y-6">
          <div>
            <h2 className="text-xl font-semibold text-gray-900 mb-3">Descrição</h2>
            <p className="text-gray-700 leading-relaxed">{kit.description || 'Sem descrição disponível.'}</p>
          </div>

          {kit.items && kit.items.length > 0 && (
            <div>
              <h2 className="text-xl font-semibold text-gray-900 mb-3">Itens Inclusos</h2>
              <ul className="space-y-2">
                {kit.items.map((item, index) => (
                  <li key={index} className="flex items-center text-gray-700">
                    <CheckCircle className="w-4 h-4 text-green-500 mr-2 flex-shrink-0" />
                    {item}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Botão de Locação */}
          <div className="pt-4 border-t">
            <button
              onClick={() => navigate(`/kits?id=${kit.id}`)}
              className="w-full bg-blue-600 text-white py-3 px-6 rounded-lg hover:bg-blue-700 transition-colors flex items-center justify-center"
            >
              <Calendar className="w-5 h-5 mr-2" />
              Solicitar Locação
            </button>
          </div>
        </div>
      </div>

      {/* Especificações Técnicas */}
      {kit.specifications && (
        <div className="bg-gray-50 rounded-lg p-6">
          <h2 className="text-xl font-semibold text-gray-900 mb-4">Especificações Técnicas</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {Object.entries(kit.specifications).map(([key, value]) => (
              <div key={key} className="flex justify-between">
                <span className="font-medium text-gray-700 capitalize">{key.replace(/([A-Z])/g, ' $1')}:</span>
                <span className="text-gray-900">{value}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}