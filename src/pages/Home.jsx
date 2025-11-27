import { Link } from 'react-router-dom'
import Chip from '../components/Chip'
import { subscribeKits } from '../api'
import { useEffect, useState } from 'react'
import { Star, ArrowRight, ChevronLeft, ChevronRight } from 'lucide-react'

const FeaturedKitCard = ({ kit }) => {
  const imageUrls = Array.isArray(kit.imageUrls) && kit.imageUrls.length > 0 ? kit.imageUrls : (kit.imageUrl ? [kit.imageUrl] : [])
  const [currentImageIndex, setCurrentImageIndex] = useState(0)
  const hasMultipleImages = imageUrls.length > 1

  // Auto-play do carrossel (3 segundos)
  useEffect(() => {
    if (!hasMultipleImages) return

    const interval = setInterval(() => {
      setCurrentImageIndex((prev) => (prev + 1) % imageUrls.length)
    }, 3000)

    return () => clearInterval(interval)
  }, [hasMultipleImages, imageUrls.length])

  const nextImage = (e) => {
    e.preventDefault()
    e.stopPropagation()
    setCurrentImageIndex((prev) => (prev + 1) % imageUrls.length)
  }

  const prevImage = (e) => {
    e.preventDefault()
    e.stopPropagation()
    setCurrentImageIndex((prev) => (prev - 1 + imageUrls.length) % imageUrls.length)
  }

  return (
    <Link 
      to={`/kits?kit=${kit.id}`}
      className="group relative rounded-xl overflow-hidden border border-gray-200 hover:border-primary hover:shadow-xl transition-all duration-300 bg-white"
      aria-label={`Ver detalhes do kit ${kit.title}`}
    >
      {imageUrls.length > 0 ? (
        <div className="relative aspect-video overflow-hidden" role="img" aria-label={`Galeria de imagens do kit ${kit.title}`}>
          <img 
            src={imageUrls[currentImageIndex]} 
            alt={`${kit.title} - Imagem ${currentImageIndex + 1} de ${imageUrls.length}`} 
            className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-300"
          />
          {hasMultipleImages && (
            <>
              <button
                onClick={prevImage}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault()
                    prevImage(e)
                  }
                }}
                className="absolute left-2 top-1/2 -translate-y-1/2 bg-black/60 text-white p-1.5 rounded-full opacity-0 group-hover:opacity-100 transition hover:bg-black/80 z-10 focus:opacity-100 focus:ring-2 focus:ring-white"
                aria-label="Imagem anterior do carrossel"
                tabIndex={0}
              >
                <ChevronLeft size={20} />
              </button>
              <button
                onClick={nextImage}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault()
                    nextImage(e)
                  }
                }}
                className="absolute right-2 top-1/2 -translate-y-1/2 bg-black/60 text-white p-1.5 rounded-full opacity-0 group-hover:opacity-100 transition hover:bg-black/80 z-10 focus:opacity-100 focus:ring-2 focus:ring-white"
                aria-label="Próxima imagem do carrossel"
                tabIndex={0}
              >
                <ChevronRight size={20} />
              </button>
              <div className="absolute bottom-2 left-1/2 -translate-x-1/2 flex gap-1.5" role="tablist" aria-label="Indicadores do carrossel">
                {imageUrls.map((_, idx) => (
                  <div
                    key={idx}
                    className={`w-2 h-2 rounded-full transition ${idx === currentImageIndex ? 'bg-white scale-125' : 'bg-white/60'}`}
                    role="tab"
                    aria-selected={idx === currentImageIndex}
                    aria-label={`Imagem ${idx + 1} de ${imageUrls.length}`}
                  />
                ))}
              </div>
              <div className="absolute top-2 right-2 bg-black/70 text-white text-xs px-2 py-1 rounded" aria-live="polite">
                {currentImageIndex + 1} de {imageUrls.length}
              </div>
            </>
          )}
          <div className="absolute top-2 left-2 bg-yellow-500 text-white text-xs px-2 py-1 rounded flex items-center gap-1" aria-label="Kit em destaque">
            <Star size={12} fill="white" />
            Destaque
          </div>
        </div>
      ) : (
        <div className="aspect-video bg-gray-100 flex items-center justify-center" role="img" aria-label="Imagem não disponível">
          <span className="text-gray-400">Sem imagem</span>
        </div>
      )}
      <div className="p-4">
        <h3 className="font-semibold text-lg text-midnight mb-1 group-hover:text-primary transition">
          {kit.title}
        </h3>
        {kit.description && (
          <p className="text-sm text-gray-600 mb-2 line-clamp-2">{kit.description}</p>
        )}
        <div className="flex items-center justify-between">
          <span className="text-xl font-bold text-primary">
            R$ {Number(kit.price || 0).toFixed(2)}
          </span>
          {Number(kit.stock || 0) > 0 ? (
            <span className="text-xs text-green-600 bg-green-50 px-2 py-1 rounded">
              Em estoque
            </span>
          ) : (
            <span className="text-xs text-red-600 bg-red-50 px-2 py-1 rounded">
              Esgotado
            </span>
          )}
        </div>
      </div>
    </Link>
  )
}

export default function Home() {
  const [featuredKits, setFeaturedKits] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const unsub = subscribeKits(
      (items) => {
        const featured = items.filter(kit => kit.featured === true).slice(0, 6)
        setFeaturedKits(featured)
        setLoading(false)
      },
      (err) => {
        console.error('Erro ao carregar kits em destaque:', err)
        setLoading(false)
      }
    )
    return () => unsub()
  }, [])

  return (
    <section className="mx-auto max-w-6xl px-4 py-10">
      <div className="rounded-2xl p-10 text-center bg-gradient-to-br from-primary via-secondary to-sunshine text-white shadow-xl hero-gradient">
        <h1 className="text-4xl font-extrabold mb-3 drop-shadow">WM Locação</h1>
        <p className="text-white/90 mb-6">Conforto, estilo e praticidade nos seus kits de roupa de cama.</p>
        <Link to="/kits" className="inline-block bg-white text-midnight font-semibold px-8 py-3 rounded-full shadow hover:bg-white/90 transition cta-btn">Ver Kits</Link>
      </div>

      {/* Seção de Kits em Destaque */}
      {!loading && featuredKits.length > 0 && (
        <div className="mt-10">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-2xl font-bold text-midnight flex items-center gap-2">
              <Star className="text-yellow-500 fill-yellow-500" size={28} />
              Kits em Destaque
            </h2>
            <Link to="/kits" className="text-primary hover:text-primary/80 font-semibold flex items-center gap-1">
              Ver todos <ArrowRight size={16} />
            </Link>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {featuredKits.map((kit) => (
              <FeaturedKitCard key={kit.id} kit={kit} />
            ))}
          </div>
        </div>
      )}

      <div className="mt-8 p-4 rounded-2xl callout-gradient border text-midnight shadow bg-white/80 backdrop-blur-sm">
        <p className="font-bold mb-2 text-midnight/80">Explore por seção</p>
        <div className="flex flex-wrap gap-2">
          <Link to="/kits?category=promocoes" className="chip ring-2 ring-primary/20">Promoções</Link>
          <Link to="/kits?category=mais-pedidos" className="chip ring-2 ring-primary/20">Mais Pedidos</Link>
          <Link to="/kits?category=novidades" className="chip ring-2 ring-primary/20">Novidades</Link>
        </div>
      </div>

      <div className="mt-10 grid grid-cols-1 sm:grid-cols-3 gap-6">
        <div className="rounded-xl p-6 bg-leafy/10 border border-leafy/30 card-leafy">
          <h3 className="font-semibold text-leafy mb-2 text-leafy">Qualidade Premium</h3>
          <p className="text-midnight/80">Tecidos macios e duráveis para noites de sono impecáveis.</p>
        </div>
        <div className="rounded-xl p-6 bg-sunshine/10 border border-sunshine/30 card-sunshine">
          <h3 className="font-semibold text-sunshine mb-2 text-sunshine">Entrega Rápida</h3>
          <p className="text-midnight/80">Receba seus kits com agilidade e sem complicações.</p>
        </div>
        <div className="rounded-xl p-6 bg-secondary/10 border border-secondary/30 card-secondary">
          <h3 className="font-semibold text-secondary mb-2 text-secondary">Variedade de Opções</h3>
          <p className="text-midnight/80">Escolha entre estilos e cores para qualquer ocasião.</p>
        </div>
      </div>
    </section>
  )
}