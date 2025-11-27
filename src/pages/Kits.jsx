import { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import Chip from '../components/Chip'
import { subscribeKits, fetchKitsOnce, validatePartnerCode } from '../api'
import { ChevronLeft, ChevronRight } from 'lucide-react'

export default function Kits() {
  const [kits, setKits] = useState([])
  const [loading, setLoading] = useState(true)
  const [query, setQuery] = useState('')
  const [categorySlug, setCategorySlug] = useState('')
  const [visibleCount, setVisibleCount] = useState(9)
  const [errorMsg, setErrorMsg] = useState('')
  const [searchParams, setSearchParams] = useSearchParams()
  const [selectedKitId, setSelectedKitId] = useState(null)

  const slugify = (s) => (s || '')
    .toString()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-')

  useEffect(() => {
    const unsub = subscribeKits(
      (items) => {
        setKits(items)
        setLoading(false)
      },
      async (err) => {
        console.error('Erro ao carregar kits:', err)
        setErrorMsg('Conexão instável com o servidor. Exibindo dados armazenados quando disponíveis.')
        try {
          const once = await fetchKitsOnce()
          setKits(once)
        } catch (e) {
          console.error('Leitura única também falhou:', e)
        } finally {
          setLoading(false)
        }
      }
    )
    return () => unsub()
  }, [])

  useEffect(() => {
    const initialCat = searchParams.get('category') || ''
    const initialQ = searchParams.get('q') || ''
    const kitId = searchParams.get('kit') || ''
    const initialSlug = slugify(initialCat)
    if (initialSlug !== categorySlug) setCategorySlug(initialSlug)
    if (initialQ !== query) setQuery(initialQ)
    if (kitId && kitId !== selectedKitId) setSelectedKitId(kitId)
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams])

  const updateCategory = (nextSlug) => {
    const slug = slugify(nextSlug)
    setCategorySlug(slug)
    const next = new URLSearchParams(searchParams)
    if (slug) next.set('category', slug); else next.delete('category')
    if (query) next.set('q', query); else next.delete('q')
    setSearchParams(next, { replace: false })
  }

  const updateQuery = (nextQ) => {
    setQuery(nextQ)
    const next = new URLSearchParams(searchParams)
    if (categorySlug) next.set('category', categorySlug); else next.delete('category')
    if (nextQ) next.set('q', nextQ); else next.delete('q')
    setSearchParams(next, { replace: false })
  }

  const whatsapp = (kit) => `https://wa.me/5564993162990?text=Olá! Tenho interesse no ${encodeURIComponent(kit.title)}`
  const categoriesData = useMemo(() => {
    const map = new Map()
    kits.forEach(k => {
      const label = (k.category || '').trim()
      if (!label) return
      const slug = slugify(label)
      if (!map.has(slug)) map.set(slug, { slug, label, count: 0 })
      map.get(slug).count += 1
    })
    return Array.from(map.values())
  }, [kits])
  const labelBySlug = useMemo(() => {
    const m = new Map()
    categoriesData.forEach(({ slug, label }) => m.set(slug, label))
    return m
  }, [categoriesData])
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return kits.filter(k => {
      const matchText = !q || `${k.title} ${k.description}`.toLowerCase().includes(q)
      const matchCat = !categorySlug || slugify(k.category || '') === categorySlug
      return matchText && matchCat
    })
  }, [kits, query, categorySlug])

  useEffect(() => {
    const label = categorySlug ? labelBySlug.get(categorySlug) : ''
    const parts = ['Kits – WM Locação']
    if (label) parts.unshift(`Categoria: ${label}`)
    if (query.trim()) parts.unshift(`Busca: ${query.trim()}`)
    document.title = parts.join(' | ')
  }, [categorySlug, query, labelBySlug])
  const paginated = useMemo(() => filtered.slice(0, visibleCount), [filtered, visibleCount])
  
  const KitCard = ({ kit, autoOpenModal }) => {
    const [currentImageIndex, setCurrentImageIndex] = useState(0)
    const [showDetails, setShowDetails] = useState(false)
    const [pickupDate, setPickupDate] = useState('')
    const [returnDate, setReturnDate] = useState('')
    const [partnerCode, setPartnerCode] = useState('')
    const [codeValidation, setCodeValidation] = useState({ valid: null, message: '' })
    const imageUrls = Array.isArray(kit.imageUrls) && kit.imageUrls.length > 0 ? kit.imageUrls : (kit.imageUrl ? [kit.imageUrl] : [])
    const hasMultipleImages = imageUrls.length > 1

    // Abrir modal automaticamente se autoOpenModal for true
    useEffect(() => {
      if (autoOpenModal) {
        setShowDetails(true)
        // Remover o parâmetro kit da URL
        const newParams = new URLSearchParams(searchParams)
        newParams.delete('kit')
        setSearchParams(newParams, { replace: true })
        setSelectedKitId(null)
      }
    }, [autoOpenModal])

    const generateWhatsAppLink = () => {
      let message = `Olá! Tenho interesse no ${kit.title}`
      if (pickupDate || returnDate) {
        message += '\n\n📅 Detalhes da locação:'
        if (pickupDate) message += `\n• Data de retirada: ${new Date(pickupDate).toLocaleDateString('pt-BR')}`
        if (returnDate) message += `\n• Data de devolução: ${new Date(returnDate).toLocaleDateString('pt-BR')}`
      }
      if (partnerCode.trim()) {
        message += `\n\n🎫 Código parceiro: ${partnerCode.toUpperCase()}`
      }
      return `https://wa.me/5564993162990?text=${encodeURIComponent(message)}`
    }

    const nextImage = (e) => {
      e.stopPropagation()
      setCurrentImageIndex((prev) => (prev + 1) % imageUrls.length)
    }

    const prevImage = (e) => {
      e.stopPropagation()
      setCurrentImageIndex((prev) => (prev - 1 + imageUrls.length) % imageUrls.length)
    }

    return (
      <>
        <div className="border rounded-xl p-4 shadow-sm bg-white hover:shadow-md hover:border-secondary transition">
          {imageUrls.length > 0 ? (
            <div className="relative h-48 w-full rounded mb-3 overflow-hidden bg-gray-100 group">
              <img 
                src={imageUrls[currentImageIndex]} 
                alt={`${kit.title} - Imagem ${currentImageIndex + 1}`}
                loading="lazy"
                className="w-full h-full object-cover"
                style={{ display: 'block' }}
              />
              {hasMultipleImages && (
                <>
                  <button
                    onClick={prevImage}
                    className="absolute left-2 top-1/2 -translate-y-1/2 bg-black/60 text-white p-1.5 rounded-full opacity-100 md:opacity-0 md:group-hover:opacity-100 transition hover:bg-black/80 z-10"
                    aria-label="Imagem anterior"
                  >
                    <ChevronLeft size={20} />
                  </button>
                  <button
                    onClick={nextImage}
                    className="absolute right-2 top-1/2 -translate-y-1/2 bg-black/60 text-white p-1.5 rounded-full opacity-100 md:opacity-0 md:group-hover:opacity-100 transition hover:bg-black/80 z-10"
                    aria-label="Próxima imagem"
                  >
                    <ChevronRight size={20} />
                  </button>
                  <div className="absolute bottom-2 left-1/2 -translate-x-1/2 flex gap-1.5">
                    {imageUrls.map((_, idx) => (
                      <button
                        key={idx}
                        onClick={(e) => {
                          e.stopPropagation()
                          setCurrentImageIndex(idx)
                        }}
                        className={`w-2 h-2 rounded-full transition ${idx === currentImageIndex ? 'bg-white scale-125' : 'bg-white/60'}`}
                        aria-label={`Ir para imagem ${idx + 1}`}
                      />
                    ))}
                  </div>
                  <div className="absolute top-2 right-2 bg-black/70 text-white text-xs px-2 py-1 rounded">
                    {currentImageIndex + 1}/{imageUrls.length}
                  </div>
                </>
              )}
            </div>
          ) : (
            <div className="h-48 bg-gray-100 rounded mb-3 flex items-center justify-center">
              <span className="text-gray-400 text-sm">Sem imagem</span>
            </div>
          )}
          <h3 className="text-lg font-semibold text-midnight">{kit.title}</h3>
          <p className="text-sm text-midnight/70 mb-2">{kit.description}</p>
          {kit.category && (
            <Chip onClick={() => updateCategory(slugify(kit.category))} className="ring-2 ring-primary/20">{kit.category}</Chip>
          )}
          <p className="mt-2 font-bold text-primary text-xl">R$ {kit.price.toFixed(2)}</p>
          <div className="mt-4 flex gap-2">
            <a 
              href={whatsapp(kit)} 
              target="_blank" 
              rel="noreferrer" 
              className="flex-1 bg-green-600 text-white px-3 py-2 rounded hover:bg-green-700 transition text-center font-medium"
              style={{ opacity: 1, visibility: 'visible', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}
            >
              Solicitar via WhatsApp
            </a>
            <button 
              onClick={() => setShowDetails(true)}
              aria-label={`Ver detalhes de ${kit.title}`} 
              className="border-2 border-secondary text-secondary px-3 py-2 rounded hover:bg-secondary hover:text-white transition font-medium"
            >
              Ver Detalhes
            </button>
          </div>
        </div>

        {/* Modal de Detalhes */}
        {showDetails && (
          <div 
            className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4"
            onClick={() => setShowDetails(false)}
            role="dialog"
            aria-modal="true"
            aria-labelledby="modal-title"
          >
            <div 
              className="bg-white rounded-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="p-6">
                <div className="flex justify-between items-start mb-4">
                  <h2 id="modal-title" className="text-2xl font-bold text-midnight">{kit.title}</h2>
                  <button 
                    onClick={() => setShowDetails(false)}
                    className="text-gray-500 hover:text-gray-700 text-2xl leading-none focus:ring-2 focus:ring-blue-500 focus:outline-none"
                    aria-label="Fechar modal"
                  >
                    ×
                  </button>
                </div>

                {imageUrls.length > 0 && (
                  <div className="mb-4">
                    <div className="relative h-64 w-full rounded overflow-hidden bg-gray-100 mb-2 group">
                      <img 
                        src={imageUrls[currentImageIndex]} 
                        alt={`${kit.title} - Imagem ${currentImageIndex + 1}`}
                        className="w-full h-full object-contain"
                      />
                      {hasMultipleImages && (
                        <>
                          <button
                            onClick={prevImage}
                            className="absolute left-2 top-1/2 -translate-y-1/2 bg-black/60 text-white p-2 rounded-full hover:bg-black/80 transition"
                          >
                            <ChevronLeft size={24} />
                          </button>
                          <button
                            onClick={nextImage}
                            className="absolute right-2 top-1/2 -translate-y-1/2 bg-black/60 text-white p-2 rounded-full hover:bg-black/80 transition"
                          >
                            <ChevronRight size={24} />
                          </button>
                        </>
                      )}
                    </div>
                    {hasMultipleImages && (
                      <div className="grid grid-cols-4 gap-2">
                        {imageUrls.map((url, idx) => (
                          <button
                            key={idx}
                            onClick={(e) => {
                              e.stopPropagation()
                              setCurrentImageIndex(idx)
                            }}
                            className={`aspect-square rounded overflow-hidden border-2 transition ${idx === currentImageIndex ? 'border-primary' : 'border-transparent'}`}
                          >
                            <img 
                              src={url} 
                              alt={`Miniatura ${idx + 1}`}
                              className="w-full h-full object-cover"
                            />
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                <div className="space-y-3">
                  <div>
                    <h3 className="font-semibold text-midnight mb-1">Descrição</h3>
                    <p className="text-gray-700">{kit.description || 'Sem descrição disponível'}</p>
                  </div>

                  {kit.category && (
                    <div>
                      <h3 className="font-semibold text-midnight mb-1">Categoria</h3>
                      <Chip className="ring-2 ring-primary/20">{kit.category}</Chip>
                    </div>
                  )}

                  <div>
                    <h3 className="font-semibold text-midnight mb-1">Preço</h3>
                    <p className="text-2xl font-bold text-primary">R$ {kit.price.toFixed(2)}</p>
                  </div>

                  {kit.stock !== undefined && (
                    <div>
                      <h3 className="font-semibold text-midnight mb-1">Estoque</h3>
                      <p className={`${Number(kit.stock) > 0 ? 'text-green-600' : 'text-red-600'}`}>
                        {Number(kit.stock) > 0 ? `${kit.stock} unidades disponíveis` : 'Esgotado'}
                      </p>
                    </div>
                  )}

                  <div className="border-t pt-3 mt-3">
                    <h3 className="font-semibold text-midnight mb-3">📅 Datas da Locação</h3>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label htmlFor="pickupDate" className="block text-sm font-medium text-gray-700 mb-1">
                          Data de Retirada
                        </label>
                        <input
                          type="date"
                          id="pickupDate"
                          value={pickupDate}
                          onChange={(e) => setPickupDate(e.target.value)}
                          min={new Date().toISOString().split('T')[0]}
                          className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-primary focus:border-primary"
                        />
                      </div>
                      <div>
                        <label htmlFor="returnDate" className="block text-sm font-medium text-gray-700 mb-1">
                          Data de Devolução
                        </label>
                        <input
                          type="date"
                          id="returnDate"
                          value={returnDate}
                          onChange={(e) => setReturnDate(e.target.value)}
                          min={pickupDate || new Date().toISOString().split('T')[0]}
                          className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-primary focus:border-primary"
                        />
                      </div>
                    </div>
                    <p className="text-xs text-gray-500 mt-2">
                      As datas selecionadas serão incluídas na mensagem do WhatsApp
                    </p>
                  </div>

                  {/* Campo de Código de Parceiro */}
                  <div className="border-t pt-4">
                    <label htmlFor="partnerCode" className="block text-sm font-medium text-gray-700 mb-2">
                      🎫 Código de Indicação (Opcional)
                    </label>
                    <input
                      type="text"
                      id="partnerCode"
                      value={partnerCode}
                      onChange={async (e) => {
                        const code = e.target.value
                        setPartnerCode(code)
                        if (code.trim()) {
                          const validation = await validatePartnerCode(code)
                          setCodeValidation(validation)
                        } else {
                          setCodeValidation({ valid: null, message: '' })
                        }
                      }}
                      placeholder="Ex: JOAO-ESTRELA"
                      className={`w-full border rounded-lg px-3 py-2 focus:ring-2 focus:ring-primary focus:border-primary uppercase ${
                        codeValidation.valid === true ? 'border-green-500' :
                        codeValidation.valid === false ? 'border-red-500' :
                        'border-gray-300'
                      }`}
                      aria-describedby="partnerCodeHelp"
                      aria-invalid={codeValidation.valid === false}
                    />
                    {codeValidation.message && (
                      <p id="partnerCodeMessage" className={`text-xs mt-1 ${codeValidation.valid ? 'text-green-600' : 'text-red-600'}`}>
                        {codeValidation.message}
                      </p>
                    )}
                    <p id="partnerCodeHelp" className="text-xs text-gray-500 mt-1">
                      Digite o código do parceiro que indicou nossos serviços
                    </p>
                  </div>
                </div>

                <div className="mt-6 flex gap-3">
                  <a 
                    href={generateWhatsAppLink()} 
                    target="_blank" 
                    rel="noreferrer" 
                    className="flex-1 bg-green-600 text-white px-4 py-3 rounded-lg hover:bg-green-700 transition text-center font-semibold focus:ring-2 focus:ring-green-500 focus:outline-none"
                    aria-label="Enviar solicitação via WhatsApp"
                  >
                    Solicitar via WhatsApp
                  </a>
                  <button 
                    onClick={() => setShowDetails(false)}
                    className="border-2 border-gray-300 px-4 py-3 rounded-lg hover:bg-gray-50 transition font-semibold focus:ring-2 focus:ring-gray-500 focus:outline-none"
                    aria-label="Fechar detalhes do kit"
                  >
                    Fechar
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </>
    )
  }
  
  const KitImage = ({ imageUrl, thumbUrl, alt }) => {
    const [loaded, setLoaded] = useState(false)
    return (
      <div className="relative h-36 w-full rounded mb-3 overflow-hidden bg-gray-100">
        {!loaded && (thumbUrl || imageUrl) && (
          <img src={thumbUrl || imageUrl} alt="" aria-hidden="true" className="absolute inset-0 w-full h-full object-cover blur-md scale-105" />
        )}
        <img
          src={imageUrl}
          srcSet={`${thumbUrl || imageUrl} 480w, ${imageUrl} 800w`}
          sizes="(max-width: 640px) 480px, 800px"
          alt={alt}
          loading="lazy"
          onLoad={() => setLoaded(true)}
          className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-300 ${loaded ? 'opacity-100' : 'opacity-0'}`}
        />
      </div>
    )
  }
  return (
    <section className="mx-auto max-w-6xl px-4 py-10">
      <h2 className="text-3xl font-extrabold mb-6 text-midnight">Kits</h2>
      {/* Callout com chips de categorias em destaque */}
      {categoriesData.length > 0 && (
        <div className="callout-gradient border rounded-xl p-4 mb-6">
          <p className="text-sm text-midnight/80 mb-2">Explore por categoria:</p>
          <div className="flex flex-wrap gap-2">
            <Chip active={!categorySlug} to={query ? `/kits?category=&q=${encodeURIComponent(query)}` : '/kits'} className="ring-2 ring-primary/30 shadow-[0_1px_0_rgba(0,0,0,0.04)]">Todas</Chip>
            {categoriesData.map((cat) => (
              <Chip
                key={cat.slug}
                active={categorySlug === cat.slug}
                count={cat.count}
                to={query ? `/kits?category=${cat.slug}&q=${encodeURIComponent(query)}` : `/kits?category=${cat.slug}`}
                className="ring-2 ring-primary/20"
              >
                {cat.label}
              </Chip>
            ))}
          </div>
        </div>
      )}
      <div className="mb-6 grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
        <div>
          <label htmlFor="search" className="block text-sm font-medium text-midnight">Buscar kits</label>
          <input id="search" value={query} onChange={(e)=>updateQuery(e.target.value)} placeholder="Ex.: Edredom, Lençol..." className="w-full border rounded p-2 focus:ring-2 focus:ring-secondary bg-white text-midnight" />
        </div>
        <div>
          <label htmlFor="category" className="block text-sm font-medium text-midnight">Categoria</label>
          <select id="category" value={categorySlug} onChange={(e)=>updateCategory(e.target.value)} className="w-full border rounded p-2 focus:ring-2 focus:ring-primary bg-white text-midnight">
            <option value="">Todas categorias</option>
            {categoriesData.map((cat)=> (
              <option key={cat.slug} value={cat.slug}>{cat.label}</option>
            ))}
          </select>
        </div>
        <div className="flex sm:justify-end">
          <button aria-label="Limpar filtros" className="px-3 py-2 rounded border hover:border-secondary hover:text-secondary transition" onClick={() => { updateCategory(''); updateQuery('') }}>Limpar filtros</button>
        </div>
      </div>
      {errorMsg && (
        <div className="mb-4 rounded border border-yellow-300 bg-yellow-50 text-yellow-800 p-3 text-sm">
          {errorMsg}
        </div>
      )}
      {loading ? (
        <p className="text-gray-600">Carregando kits...</p>
      ) : filtered.length === 0 ? (
        <p className="text-gray-600">Nenhum kit cadastrado ainda.</p>
      ) : (
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
        {paginated.map((kit)=> (
          <KitCard 
            key={kit.id} 
            kit={kit} 
            autoOpenModal={selectedKitId === kit.id}
          />
        ))}
      </div>
      )}
      {filtered.length > paginated.length && (
        <div className="mt-6 text-center">
        <button aria-label="Carregar mais kits" className="px-4 py-2 rounded text-white bg-gradient-to-r from-secondary to-primary shadow hover:opacity-90 transition" onClick={()=>setVisibleCount((c)=>c+9)}>Carregar mais</button>
        </div>
      )}
    </section>
  )
}
