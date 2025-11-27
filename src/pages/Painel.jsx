import { auth, signOut } from '../firebase'
import { useEffect, useState } from 'react'
import Chip from '../components/Chip'
import { PackagePlus, Pencil, Trash2, Upload, LoaderCircle } from 'lucide-react'
import { PackageOpen, CheckCircle2, Award } from 'lucide-react'
const slugify = (s) => (s || '').toLowerCase().normalize('NFD').replace(/\p{Diacritic}/gu, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '')
import { subscribeKits, createKit, updateKit, deleteKit, uploadKitImageWithProgress, deleteImageByPath, fetchKitsOnce } from '../firebase/kits'
import Rentals from './Rentals'
import Dashboard from './Dashboard'
import Funcionamento from './Funcionamento'
import Indicacoes from './Indicacoes'

export default function Painel() {
  const [kits, setKits] = useState([])
  const [loading, setLoading] = useState(true)
  const [editingId, setEditingId] = useState(null)
  const [form, setForm] = useState({ title: '', description: '', price: '', category: '', stock: '', imageFiles: [], imageUrls: [], imagePaths: [], featured: false })
  const [errors, setErrors] = useState({})
  const [saving, setSaving] = useState(false)
  const [status, setStatus] = useState('')
  const [uploadProgress, setUploadProgress] = useState(0)
  const [activeCat, setActiveCat] = useState('')
  const [activeTab, setActiveTab] = useState('kits')
  const [previewUrls, setPreviewUrls] = useState([])

  useEffect(() => {
    const unsub = subscribeKits(
      (items) => {
        setKits(items)
        setLoading(false)
      },
      async (err) => {
        console.error('Erro ao ouvir kits (Painel):', err)
        try {
          const once = await fetchKitsOnce()
          setKits(once)
        } catch (e) {
          console.error('Leitura única de kits falhou (Painel):', e)
        } finally {
          setLoading(false)
        }
      }
    )
    return () => unsub()
  }, [])

  const resetForm = () => {
    setEditingId(null)
    setForm({ title: '', description: '', price: '', category: '', stock: '', imageFiles: [], imageUrls: [], imagePaths: [], featured: false })
    setErrors({})
    setPreviewUrls([])
  }

  const startEdit = (kit) => {
    setEditingId(kit.id)
    const fmtPrice = typeof kit.price === 'number' ? new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(kit.price) : String(kit.price ?? '')
    setForm({ 
      title: kit.title || '', 
      description: kit.description || '', 
      price: fmtPrice, 
      category: kit.category || '', 
      stock: String(kit.stock ?? ''), 
      imageFiles: [], 
      imageUrls: Array.isArray(kit.imageUrls) ? kit.imageUrls : (kit.imageUrl ? [kit.imageUrl] : []), 
      imagePaths: Array.isArray(kit.imagePaths) ? kit.imagePaths : (kit.imagePath ? [kit.imagePath] : []),
      featured: kit.featured || false
    })
    setStatus('')
    setPreviewUrls([])
  }

  // Prévia imediata das imagens selecionadas
  useEffect(() => {
    if (form.imageFiles && form.imageFiles.length > 0) {
      const urls = form.imageFiles.map(file => URL.createObjectURL(file))
      setPreviewUrls(urls)
      return () => { urls.forEach(url => URL.revokeObjectURL(url)) }
    } else {
      setPreviewUrls([])
    }
  }, [form.imageFiles])

  const handleSubmit = async (e) => {
    e.preventDefault()
    const nextErrors = {}
    const parseMoney = (s) => {
      if (typeof s === 'number') return s
      const cleaned = String(s || '').replace(/[^0-9,.-]/g, '').replace(/\./g, '').replace(',', '.')
      const n = parseFloat(cleaned)
      return isNaN(n) ? NaN : n
    }
    if (!form.title.trim()) nextErrors.title = 'Título é obrigatório'
    const priceNumber = parseMoney(form.price)
    if (form.price === '' || isNaN(priceNumber) || priceNumber < 0) nextErrors.price = 'Preço deve ser um número ≥ 0'
    if (form.imageFiles && form.imageFiles.length > 0) {
      const allowed = ['image/jpeg', 'image/png', 'image/webp']
      const maxSize = 3 * 1024 * 1024
      for (const f of form.imageFiles) {
        if (!allowed.includes(f.type)) {
          nextErrors.imageFiles = 'Formato inválido. Use JPG, PNG ou WebP'
          break
        }
        if (f.size > maxSize) {
          nextErrors.imageFiles = 'Imagem muito grande. Máx 3MB'
          break
        }
      }
    }
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length > 0) { setStatus('Há erros no formulário'); setSaving(false); return }
    setSaving(true)
    setStatus('Salvando...')
    const withTimeout = async (promise, ms, label) => {
      let timer
      try {
        return await Promise.race([
          promise,
          new Promise((_, reject) => {
            timer = setTimeout(() => reject(new Error(`${label || 'Operação'} demorou demais`)), ms)
          }),
        ])
      } finally {
        if (timer) clearTimeout(timer)
      }
    }
    try {
      let imageUrls = form.imageUrls || []
      let imagePaths = form.imagePaths || []
      
      if (form.imageFiles && form.imageFiles.length > 0) {
        const maxSizeMB = 3
        const allowedTypes = ['image/jpeg', 'image/png', 'image/webp']
        
        // Processar cada imagem
        const uploadPromises = []
        for (const file of form.imageFiles) {
          if (!allowedTypes.includes(file.type)) throw new Error('Formato inválido. Use JPG, PNG ou WebP')
          if (file.size > maxSizeMB * 1024 * 1024) throw new Error(`Imagem muito grande. Máx ${maxSizeMB}MB`)

          const compressed = await withTimeout(compressToWebP(file), 10000, 'Compressão da imagem')
          const toUpload = compressed || file
          uploadPromises.push(
            withTimeout(
              uploadKitImageWithProgress(toUpload, (pct) => setUploadProgress(pct)),
              20000,
              'Upload da imagem'
            )
          )
        }
        
        const uploadResults = await Promise.all(uploadPromises)
        const newUrls = uploadResults.map(r => r.url)
        const newPaths = uploadResults.map(r => r.path)
        
        // Remover imagens antigas se estiver editando
        if (editingId && imagePaths.length > 0) {
          const delTimeout = 5000
          for (const path of imagePaths) {
            try { 
              await withTimeout(deleteImageByPath(path), delTimeout, 'Remoção da imagem antiga') 
            } catch {
              // Ignora erros de deleção
            }
          }
        }
        
        imageUrls = newUrls
        imagePaths = newPaths
      }
      
      const payload = { 
        title: form.title.trim(), 
        description: form.description.trim(), 
        category: form.category.trim(), 
        price: priceNumber || 0, 
        imageUrls, 
        imagePaths,
        featured: form.featured || false
      }
      if (form.stock !== '') payload.stock = Math.max(0, parseInt(form.stock || '0', 10))
      
      // Manter compatibilidade com versão antiga (imageUrl)
      if (imageUrls.length > 0) payload.imageUrl = imageUrls[0]
      if (imagePaths.length > 0) payload.imagePath = imagePaths[0]
      
      if (!payload.title) throw new Error('Título é obrigatório')
      if (editingId) {
        await withTimeout(updateKit(editingId, payload), 10000, 'Atualização do kit')
      } else {
        await withTimeout(createKit(payload), 10000, 'Criação do kit')
      }
      resetForm()
      setStatus('Salvo com sucesso!')
    } catch (err) {
      setStatus('Erro: ' + (err?.message || 'Falha ao salvar'))
    } finally {
      setSaving(false)
      setUploadProgress(0)
    }
  }

  const handleDelete = async (id) => {
    if (!confirm('Deseja excluir este kit?')) return
    setStatus('Excluindo...')
    try {
      const withTimeoutDel = async (promise, ms, label) => {
        let timer
        try {
          return await Promise.race([
            promise,
            new Promise((_, reject) => { timer = setTimeout(() => reject(new Error(`${label || 'Operação'} demorou demais`)), ms) }),
          ])
        } finally { if (timer) clearTimeout(timer) }
      }
      await withTimeoutDel(deleteKit(id), 8000, 'Exclusão do kit')
      const kit = kits.find(k=>k.id===id)
      
      // Deletar todas as imagens do kit
      const pathsToDel = []
      if (kit?.imagePaths && Array.isArray(kit.imagePaths)) {
        pathsToDel.push(...kit.imagePaths)
      } else if (kit?.imagePath) {
        pathsToDel.push(kit.imagePath)
      }
      
      for (const path of pathsToDel) {
        try { 
          await withTimeoutDel(deleteImageByPath(path), 5000, 'Remoção da imagem') 
        } catch {
          // Ignora erros de deleção
        }
      }
      
      setStatus('Excluído')
    } catch (err) {
      setStatus('Erro: ' + (err?.message || 'Falha ao excluir'))
    }
  }

  async function compressToWebP(file) {
    if (file.type === 'image/webp') return null
    try {
      const bitmap = await createImageBitmap(file)
      const canvas = document.createElement('canvas')
      canvas.width = bitmap.width
      canvas.height = bitmap.height
      const ctx = canvas.getContext('2d')
      ctx.drawImage(bitmap, 0, 0)
      const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/webp', 0.8))
      if (!blob) return null
      return new File([blob], file.name.replace(/\.[^.]+$/, '.webp'), { type: 'image/webp' })
    } catch {
      return null
    }
  }

  const categories = Array.from(new Set((kits || []).map((k) => (k.category || '').trim()).filter(Boolean))).sort()
  const counts = categories.reduce((acc, c) => {
    acc[c] = (kits || []).filter((k) => (k.category || '').trim() === c).length
    return acc
  }, {})
  const filtered = activeCat ? kits.filter((k) => (k.category || '').trim() === activeCat) : kits

  return (
    <section className="mx-auto max-w-6xl px-4 py-8">
      <div className="rounded-xl bg-white shadow-sm border overflow-hidden mb-6">
        <div className="bg-white text-midnight px-6 py-4 flex items-center justify-between">
          <h2 className="text-xl md:text-2xl font-semibold">Painel Administrativo</h2>
          <button onClick={() => signOut(auth)} className="bg-white border border-gray-300 hover:bg-gray-50 text-midnight px-3 py-2 rounded transition">Sair</button>
        </div>
        <nav className="px-4 md:px-6 py-3 bg-white">
          <div className="flex flex-wrap items-center gap-2">
            <TabButton active={activeTab==='kits'} onClick={()=>setActiveTab('kits')} icon={<PackagePlus size={16} />} label="Kits" />
            <TabButton active={activeTab==='alugueis'} onClick={()=>setActiveTab('alugueis')} icon={<PackageOpen size={16} />} label="Aluguéis" />
            <TabButton active={activeTab==='dashboard'} onClick={()=>setActiveTab('dashboard')} icon={<CheckCircle2 size={16} />} label="Dashboard" />
            <TabButton active={activeTab==='funcionamento'} onClick={()=>setActiveTab('funcionamento')} icon={<CheckCircle2 size={16} />} label="Funcionamento" />
            <TabButton active={activeTab==='indicacoes'} onClick={()=>setActiveTab('indicacoes')} icon={<Award size={16} />} label="Indicações" />
          </div>
        </nav>
      </div>
      <p className="text-gray-600 mb-6">Acesso restrito a usuários autenticados</p>

      {activeTab==='kits' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <div className="border rounded-xl p-4 shadow-sm bg-white hover:shadow-md transition">
            <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">{editingId ? (<><Pencil size={18} /> Editar Kit</>) : (<><PackagePlus size={18} /> Criar Kit</>)}</h3>
            <form onSubmit={handleSubmit} className="space-y-3" noValidate>
            <label className="block text-sm font-medium" htmlFor="title">Título <span className="text-red-600">*</span></label>
            <input id="title" aria-invalid={!!errors.title} aria-describedby={errors.title ? 'error-title' : undefined} value={form.title} onChange={(e)=>setForm({ ...form, title: e.target.value })} placeholder="Título" className={`w-full border rounded p-2 ${errors.title ? 'border-red-500' : ''}`} />
            {errors.title && <p id="error-title" className="text-xs text-red-600">{errors.title}</p>}

            <label className="block text-sm font-medium" htmlFor="description">Descrição</label>
            <textarea id="description" value={form.description} onChange={(e)=>setForm({ ...form, description: e.target.value })} placeholder="Descrição" className="w-full border rounded p-2" />

            <label className="block text-sm font-medium" htmlFor="category">Categoria</label>
            <input id="category" value={form.category} onChange={(e)=>setForm({ ...form, category: e.target.value })} placeholder="Categoria" className="w-full border rounded p-2" />

            <label className="block text-sm font-medium" htmlFor="stock">Estoque disponível</label>
            <input id="stock" type="number" min="0" value={form.stock} onChange={(e)=>setForm({ ...form, stock: e.target.value })} placeholder="Quantidade em estoque" className="w-full border rounded p-2" />

            <label className="block text-sm font-medium" htmlFor="price">Preço <span className="text-red-600">*</span></label>
            <input
              id="price"
              type="text"
              inputMode="decimal"
              aria-invalid={!!errors.price}
              aria-describedby={errors.price ? 'error-price' : undefined}
              value={form.price}
              onChange={(e)=>{
                const raw = e.target.value
                // mantém dígitos, vírgulas e pontos durante digitação
                const safe = raw.replace(/[^0-9,.]/g, '')
                setForm({ ...form, price: safe })
              }}
              onBlur={()=>{
                const n = (()=>{
                  const cleaned = String(form.price||'').replace(/[^0-9,.-]/g,'').replace(/\./g,'').replace(',', '.')
                  const num = parseFloat(cleaned)
                  return isNaN(num) ? 0 : num
                })()
                const formatted = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(n)
                setForm({ ...form, price: formatted })
              }}
              placeholder="R$ 0,00"
              className={`w-full border rounded p-2 ${errors.price ? 'border-red-500' : ''}`}
            />
            {errors.price && <p id="error-price" className="text-xs text-red-600">{errors.price}</p>}
            
            <div className="space-y-2">
              <label className="flex items-center gap-2 cursor-pointer">
                <input 
                  type="checkbox" 
                  checked={form.featured} 
                  onChange={(e) => setForm({ ...form, featured: e.target.checked })}
                  className="w-4 h-4 text-primary border-gray-300 rounded focus:ring-primary"
                />
                <span className="text-sm font-medium">⭐ Kit em Destaque (aparece na página inicial)</span>
              </label>
            </div>
            
            <div className="space-y-2">
              <label className="block text-sm font-medium" htmlFor="images">Imagens (múltiplas)</label>
              
              {/* Prévias das imagens atuais ou novas */}
              {(previewUrls.length > 0 || form.imageUrls.length > 0) && (
                <div className="grid grid-cols-3 gap-2">
                  {(previewUrls.length > 0 ? previewUrls : form.imageUrls).map((url, idx) => (
                    <div key={idx} className="relative">
                      <img src={url} alt={`Prévia ${idx + 1}`} className="h-24 w-full object-cover rounded" />
                      <button
                        type="button"
                        onClick={() => {
                          if (previewUrls.length > 0) {
                            const newFiles = Array.from(form.imageFiles).filter((_, i) => i !== idx)
                            setForm({ ...form, imageFiles: newFiles })
                          } else {
                            const newUrls = form.imageUrls.filter((_, i) => i !== idx)
                            const newPaths = form.imagePaths.filter((_, i) => i !== idx)
                            setForm({ ...form, imageUrls: newUrls, imagePaths: newPaths })
                          }
                        }}
                        className="absolute top-1 right-1 bg-red-500 text-white rounded-full p-1 hover:bg-red-600 transition"
                      >
                        <Trash2 size={12} />
                      </button>
                    </div>
                  ))}
                </div>
              )}

              {/* Área de drop e botão de upload */}
              <div
                className="dropzone"
                onDragOver={(e)=>{ e.preventDefault(); e.currentTarget.classList.add('dragover') }}
                onDragLeave={(e)=>{ e.preventDefault(); e.currentTarget.classList.remove('dragover') }}
                onDrop={(e)=>{
                  e.preventDefault(); e.currentTarget.classList.remove('dragover')
                  const files = Array.from(e.dataTransfer.files || [])
                  const validFiles = files.filter(f => ['image/jpeg','image/png','image/webp'].includes(f.type) && f.size <= 3*1024*1024)
                  if (validFiles.length !== files.length) {
                    setErrors({ ...errors, imageFiles: 'Algumas imagens são inválidas (formato ou tamanho)' })
                  } else {
                    setErrors({ ...errors, imageFiles: '' })
                  }
                  setForm({ ...form, imageFiles: [...form.imageFiles, ...validFiles] })
                }}
              >
                <p className="text-sm text-midnight/70 mb-2">Arraste as imagens aqui ou selecione abaixo</p>
                <div className="flex items-center gap-3">
                  <label htmlFor="images" className="btn-upload cursor-pointer">
                    <Upload size={16} />
                    Selecionar imagens
                  </label>
                  <input 
                    id="images" 
                    type="file" 
                    accept="image/*" 
                    multiple
                    className="sr-only" 
                    onChange={(e)=>{
                      const files = Array.from(e.target.files || [])
                      const validFiles = files.filter(f => ['image/jpeg','image/png','image/webp'].includes(f.type) && f.size <= 3*1024*1024)
                      if (validFiles.length !== files.length) {
                        setErrors({ ...errors, imageFiles: 'Algumas imagens são inválidas (formato ou tamanho)' })
                      } else {
                        setErrors({ ...errors, imageFiles: '' })
                      }
                      setForm({ ...form, imageFiles: [...form.imageFiles, ...validFiles] })
                    }} 
                  />
                </div>
                <p className="text-xs text-gray-500 mt-2">Formatos aceitos: JPG, PNG, WebP. Máx 3MB por imagem.</p>
                {errors.imageFiles && <p id="error-images" className="text-xs text-red-600">{errors.imageFiles}</p>}
                {uploadProgress > 0 && (
                  <div className="mt-3">
                    <div className="h-2 bg-gray-200 rounded">
                      <div className="h-2 bg-primary rounded" style={{ width: `${uploadProgress}%` }}></div>
                    </div>
                    <p className="text-xs text-midnight/70 mt-1">Upload: {uploadProgress}%</p>
                  </div>
                )}
              </div>
            </div>
            <div className="flex gap-2">
              <button type="submit" className="bg-secondary hover:bg-secondary/90 text-white px-4 py-2 rounded disabled:opacity-50 flex items-center gap-2 shadow-sm" disabled={saving}>
                {saving && <LoaderCircle size={16} className="animate-spin" />}
                {saving ? 'Salvando...' : (editingId ? 'Salvar' : 'Criar')}
              </button>
              {editingId && (
                <button type="button" onClick={resetForm} className="border px-4 py-2 rounded text-midnight hover:border-secondary hover:text-secondary transition">Cancelar</button>
              )}
            </div>
            </form>
            {status && (
              <div className={`mt-3 text-sm rounded p-3 ${status.startsWith('Erro') ? 'bg-red-50 text-red-700 border border-red-300' : status.includes('sucesso') || status.includes('Excluído') ? 'bg-green-50 text-green-700 border border-green-300' : 'bg-blue-50 text-blue-700 border border-blue-300'}`}>
                {status}
              </div>
            )}
          </div>

          <div className="border rounded-xl p-4 shadow-sm bg-white hover:shadow-md transition">
            <h3 className="text-lg font-semibold mb-4">Kits cadastrados</h3>
            {!loading && kits.length > 0 && (
              <div className="mb-4 p-4 rounded-xl callout-gradient text-midnight shadow">
                <p className="font-semibold mb-2">Filtrar por categoria</p>
                <div className="flex flex-wrap gap-2">
                  <Chip className="ring-2 ring-primary/20" active={!activeCat} onClick={() => setActiveCat('')}>Todos</Chip>
                  {categories.map((c) => {
                    const slug = slugify(c)
                    return (
                      <Chip
                        key={c}
                        className="ring-2 ring-primary/20"
                        active={activeCat === c}
                        onClick={() => setActiveCat(c)}
                        count={counts[c]}
                        to={`/kits?category=${slug}`}
                        target="_blank"
                        rel="noreferrer"
                      >
                        {c}
                      </Chip>
                    )
                  })}
                </div>
              </div>
            )}
            {loading ? (
              <p className="text-gray-600">Carregando...</p>
            ) : kits.length === 0 ? (
              <p className="text-gray-600">Nenhum kit cadastrado.</p>
            ) : (
              <ul className="space-y-3">
                {filtered.map((kit) => (
                  <li key={kit.id} className="flex items-center gap-3 border rounded p-3 bg-white hover:border-secondary hover:shadow-sm transition">
                    {kit.imageUrl ? (
                      <img src={kit.imageUrl} alt={kit.title} className="h-16 w-16 object-cover rounded" />
                    ) : (
                      <div className="h-16 w-16 bg-gray-100 rounded" />
                    )}
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        <p className="font-semibold">{kit.title}</p>
                        {kit.featured && <span className="text-xs bg-yellow-100 text-yellow-800 px-2 py-0.5 rounded">⭐ Destaque</span>}
                      </div>
                      <p className={`text-sm ${Number(kit.stock||0) <= 2 ? 'text-accent' : 'text-gray-600'}`}>
                        R$ {Number(kit.price || 0).toFixed(2)} • Estoque: {Number(kit.stock || 0)}
                        {Array.isArray(kit.imageUrls) && kit.imageUrls.length > 1 && (
                          <span className="ml-2 text-xs text-primary">📷 {kit.imageUrls.length} fotos</span>
                        )}
                      </p>
                    </div>
                    <div className="flex gap-2">
                      <button onClick={() => startEdit(kit)} className="border px-3 py-1 rounded flex items-center gap-1 hover:border-secondary hover:text-secondary transition">
                        <Pencil size={14} /> Editar
                      </button>
                      <button onClick={() => handleDelete(kit.id)} className="border px-3 py-1 rounded flex items-center gap-1 hover:border-red-500 hover:text-red-600 transition">
                        <Trash2 size={14} /> Excluir
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}

      {activeTab==='alugueis' && (
        <div className="mt-4">
          <Rentals />
        </div>
      )}

      {activeTab==='dashboard' && (
        <div className="mt-4">
          <Dashboard />
        </div>
      )}

      {activeTab==='funcionamento' && (
        <div className="mt-4">
          <Funcionamento />
        </div>
      )}

      {activeTab==='indicacoes' && (
        <div className="mt-4">
          <Indicacoes />
        </div>
      )}
    </section>
  )
}

function TabButton({ active, onClick, icon, label }) {
  return (
    <button
      onClick={onClick}
      className={`flex items-center gap-2 px-4 py-2 rounded-lg border transition ${active ? 'bg-primary/10 text-primary border-primary hover:bg-primary/15' : 'bg-white hover:bg-gray-50 border-gray-200 text-midnight'}`}
    >
      {icon}
      <span className="font-medium">{label}</span>
    </button>
  )
}