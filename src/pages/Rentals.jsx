```
import { useEffect, useMemo, useState, useRef } from 'react'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import { zodResolver } from '@hookform/resolvers/zod'
import { subscribeKits, fetchKitsOnce } from '../firebaseStub'
import { subscribeRentals, createRental, deleteRental, markRentalReturned, clientSearchRentals, fetchPendingReturns } from '../firebaseStub'
import { subscribeRentalSettings, updateRentalSettings, fetchRentalSettingsOnce } from '../firebaseStub'
import { Search, Bell, FileDown, CalendarRange, PackageCheck, PackageOpen, CheckCircle2, AlertTriangle, Trash2 } from 'lucide-react'
// Imports para exportação serão dinâmicos para reduzir bundle inicial
import { auth, onAuthStateChanged } from '../firebaseStub'
import { computeDays as computeDaysUtil, formatCurrencyBR, formatDateBR } from '../utils/format'
import { formatPhoneBR, usePhoneMask } from '../utils/phone'

export default function Rentals() {
  const [kits, setKits] = useState([])
  const [rentals, setRentals] = useState([])
  const [q, setQ] = useState('')
  const [pending, setPending] = useState([])
  const [status, setStatus] = useState('')
  const [saving, setSaving] = useState(false)
  const [page, setPage] = useState(0)
  const [settings, setSettings] = useState({ chargeOnWeekends: true, holidays: [] })
  const [negotiableEnabled, setNegotiableEnabled] = useState(false)
  const [auditNotes, setAuditNotes] = useState('')
  const [sortBy, setSortBy] = useState('') // '', 'days', 'estimated', 'status'
  const [sortDir, setSortDir] = useState('desc') // 'asc' | 'desc'
  const [user, setUser] = useState(null)
  const pageSize = 10

  // Estado controlado existente (mantido para mínima intrusão visual)
  const [form, setForm] = useState({ tenantName:'', condoName:'', aptNumber:'', phone:'', items:[], deliveryDate:'', returnDate:'' })

  // Validação com Zod + React Hook Form
  const itemSchema = z.object({
    kitId: z.string().min(1),
    title: z.string().optional(),
    quantity: z.coerce.number().int().min(1, 'Quantidade mínima é 1'),
    pricePerDay: z.number({ invalid_type_error: 'Preço deve ser número' }).min(0, 'Preço deve ser e= 0').optional(),
    negotiable: z.boolean().optional(),
    desc: z.string().min(3, 'Descrição deve ter pelo menos 3 caracteres').max(200, 'Descrição deve ter no máximo 200 caracteres').optional(),
  }).refine((it)=> !it.negotiable || it.pricePerDay !== undefined, { path: ['pricePerDay'], message: 'Informe o preço/dia quando negociável' })
  const rentalSchema = z.object({
    tenantName: z.string().min(3, 'Informe o nome completo'),
    condoName: z.string().min(1, 'Informe o condomínio'),
    aptNumber: z.string().min(1, 'Informe o apartamento'),
    phone: z.string().min(10, 'Informe o telefone'),
    deliveryDate: z.string().min(1, 'Informe a data de entrega'),
    returnDate: z.string().min(1, 'Informe a data de devolução'),
    items: z.array(itemSchema).min(1, 'Adicione pelo menos um item'),
  }).refine((d)=>{
    if (!d.deliveryDate || !d.returnDate) return false
    const s = new Date(d.deliveryDate).getTime()
    const e = new Date(d.returnDate).getTime()
    return e >= s
  }, { message: 'Data de devolução deve ser após a entrega', path: ['returnDate'] })

  const { handleSubmit, setValue, register, formState: { errors } } = useForm({
    resolver: zodResolver(rentalSchema),
    defaultValues: { tenantName:'', condoName:'', aptNumber:'', phone:'', items:[], deliveryDate:'', returnDate:'' }
  })
  const priceInputRefs = useRef({})

  // Máscara de telefone controlada via hook, sincronizada com estado local do formulário
  const [phoneMask, onPhoneChange, setPhoneMask] = usePhoneMask(form.phone)
  useEffect(() => { setPhoneMask(formatPhoneBR(form.phone)) }, [form.phone, setPhoneMask])

  useEffect(() => {
    const unsubK = subscribeKits(
      setKits,
      async (err) => {
        console.error('Erro ao ouvir kits (Rentals):', err)
        try {
          const once = await fetchKitsOnce()
          setKits(once)
        } catch (e) {
          console.error('Leitura única de kits falhou (Rentals):', e)
        }
      }
    )
    const unsubS = subscribeRentalSettings(
      setSettings,
      async (err) => {
        // Só logar erros não relacionados a conectividade
        if (err?.code !== 'unavailable' && err?.code !== 'failed-precondition') {
          console.error('Erro ao ouvir configurações de aluguel:', err)
        }
        try {
          const s = await fetchRentalSettingsOnce()
          setSettings(s)
        } catch (e) {
          // Silenciar erro offline esperado durante inicialização
          if (e?.code !== 'unavailable' && e?.code !== 'failed-precondition') {
            console.error('Leitura única de configurações falhou:', e)
          }
        }
      }
    )
    const unsubAuth = onAuthStateChanged(auth, async (u) => {
      setUser(u)
    })
    return () => { unsubK(); unsubS(); unsubAuth() }
  }, [])

  useEffect(() => {
    if (!user) return
    const unsubR = subscribeRentals(setRentals, undefined, user.uid)
    ;(async ()=>{ setPending(await fetchPendingReturns(undefined, user.uid)) })()
    return () => { unsubR() }
  }, [user])

  useEffect(()=>{ setPage(0) }, [q, rentals])

  const filtered = useMemo(()=>clientSearchRentals(rentals, q), [rentals, q])
  const sorted = useMemo(()=>{
    const arr = [...filtered]
    const kitsMap = new Map(kits.map(k=>[k.id,k]))
    const estimated = (r) => (r.items||[]).reduce((sum,it)=>{
      const price = it.pricePerDay != null ? Number(it.pricePerDay) : Number(kitsMap.get(it.kitId)?.price||0)
      return sum + (Number(r.days||0) * price * (Number(it.quantity)||1))
    }, 0)
    if (sortBy === 'days') {
      arr.sort((a,b)=> (Number(a.days||0) - Number(b.days||0)) * (sortDir==='asc'?1:-1))
    } else if (sortBy === 'estimated') {
      arr.sort((a,b)=> (estimated(a) - estimated(b)) * (sortDir==='asc'?1:-1))
    } else if (sortBy === 'status') {
      arr.sort((a,b)=> String(a.status||'').localeCompare(String(b.status||'')) * (sortDir==='asc'?1:-1))
    }
    return arr
  }, [filtered, sortBy, sortDir, kits])
  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize))
  const paged = useMemo(()=> sorted.slice(page*pageSize, (page+1)*pageSize), [sorted, page])

  const addItem = async (kitId) => {
    const kit = kits.find(k=>k.id===kitId)
    if (!kit) return
    const quantity = 1
    if ((kit.stock ?? 0) <= 0) {
      setStatus('error: Estoque insuficiente para adicionar este kit')
      return
    }
    setForm(f => {
      const nextItems = [...(f.items||[]), { kitId, title: kit.title, quantity, pricePerDay: kit.price, negotiable: false }]
      setValue('items', nextItems)
      return { ...f, items: nextItems }
    })
  }

  const removeItem = (idx) => {
    setForm(f => {
      const nextItems = (f.items||[]).filter((_,i)=>i!==idx)
      setValue('items', nextItems)
      return { ...f, items: nextItems }
    })
  }

  const updateItem = (idx, patch) => {
    setForm(f => {
      const nextItems = f.items.map((it,i)=> i===idx ? { ...it, ...patch } : it)
      setValue('items', nextItems)
      return { ...f, items: nextItems }
    })
  }

  const days = useMemo(()=>{
    if (!form.deliveryDate || !form.returnDate) return 0
    const d = new Date(form.deliveryDate).getTime()
    const r = new Date(form.returnDate).getTime()
    const rules = { chargeOnWeekends: !!settings.chargeOnWeekends, holidays: Array.isArray(settings.holidays)?settings.holidays:[], minimumDays: 1 }
    return computeDaysUtil(d, r, rules)
  }, [form.deliveryDate, form.returnDate, settings])

  const formEstimated = useMemo(()=>{
    const kitsMap = new Map(kits.map(k=>[k.id,k]))
    return (form.items||[]).reduce((sum,it)=>{
      const price = it.pricePerDay != null ? Number(it.pricePerDay) : Number(kitsMap.get(it.kitId)?.price||0)
      return sum + (Number(days||0) * price * (Number(it.quantity)||1))
    }, 0)
  }, [form.items, kits, days])

  // formatPhoneBR agora vem de '../utils/phone'

  const onSubmit = async (data) => {
    setSaving(true); setStatus('')
    try {
      const payload = { ...data }
      // auditoria: se algum item estiver com preço negociável, exigir observação
      const anyNegotiable = (payload.items||[]).some(it=>!!it.negotiable)
      if (anyNegotiable && !auditNotes.trim()) {
        setStatus('error: Informe uma observação de auditoria para preços negociáveis')
        return
      }
      // validação de estoque: cada item deve ter quantidade <= estoque
      for (const it of payload.items || []) {
        const kit = kits.find(k=>k.id===it.kitId)
        if (!kit) continue
        const qty = Number(it.quantity)||1
        const stock = Number(kit.stock||0)
        if (qty > stock) {
          setStatus(`error: Estoque insuficiente para "${kit.title}".Disponível: ${ stock }, solicitado: ${ qty } `)
          return
        }
      }
      await createRental({
        tenantName: payload.tenantName,
        condoName: payload.condoName,
        aptNumber: payload.aptNumber,
        phone: payload.phone,
        items: payload.items,
        audit: anyNegotiable ? { notes: auditNotes.trim(), at: Date.now(), user: (user?.email || '') } : null,
        deliveryDate: payload.deliveryDate,
        returnDate: payload.returnDate
      })
      setForm({ tenantName:'', condoName:'', aptNumber:'', phone:'', items:[], deliveryDate:'', returnDate:'' })
      setValue('tenantName',''); setValue('condoName',''); setValue('aptNumber',''); setValue('phone',''); setValue('items',[]); setValue('deliveryDate',''); setValue('returnDate','')
      setAuditNotes('')
      setStatus('success: Aluguel criado com sucesso')
    } catch (err) {
      setStatus('error: ' + (err?.message || 'Falha ao criar aluguel'))
    } finally { setSaving(false) }
  }

  const exportCSV = async () => {
    try {
      const kitsMap = new Map(kits.map(k=>[k.id,k]))
    const rows = filtered.map(r=>({
      tenantName: r.tenantName,
      condoName: r.condoName,
      aptNumber: r.aptNumber,
      phone: r.phone,
      items: (r.items||[]).map(it=>`${ kitsMap.get(it.kitId)?.title || it.title } x${ it.quantity } `).join('; '),
      deliveryDate: formatDateBR(r.deliveryDate),
      returnDate: formatDateBR(r.returnDate),
      days: r.days,
      status: r.status,
    }))
    const header = Object.keys(rows[0]||{a:' '})
    const csv = [header.join(','), ...rows.map(row=>header.map(h=>`"${String(row[h]||'').replace(/" / g, '"')}"`).join(','))].join('\n')
const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
const url = URL.createObjectURL(blob)
const a = document.createElement('a')
a.href = url; a.download = `rentals-${Date.now()}.csv`; a.click(); URL.revokeObjectURL(url)
setStatus('success: CSV gerado com sucesso')
    } catch {
  console.error('Falha ao exportar CSV')
  setStatus('error: Falha ao exportar CSV')
}
  }

const exportXLSX = async () => {
  setStatus('')
  try {
    const { default: XLSX } = await import('xlsx')
    const kitsMap = new Map(kits.map(k => [k.id, k]))
    const rows = filtered.map(r => ({
      Locatario: r.tenantName,
      Condominio: r.condoName,
      Apartamento: r.aptNumber,
      Telefone: r.phone,
      Itens: (r.items || []).map(it => `${kitsMap.get(it.kitId)?.title || it.title} x${it.quantity}`).join('; '),
      Entrega: formatDateBR(r.deliveryDate),
      Devolução: formatDateBR(r.returnDate),
      Diárias: r.days,
      Status: r.status,
    }))
    const ws = XLSX.utils.json_to_sheet(rows)
    const wb = XLSX.utils.book_new()
    XLSX.utils.book_append_sheet(wb, ws, 'Aluguéis')
    XLSX.writeFile(wb, `aluguéis-${Date.now()}.xlsx`)
    setStatus('success: XLSX gerado com sucesso')
  } catch {
    console.error('Falha ao exportar XLSX')
    setStatus('error: Falha ao exportar XLSX')
  }
}

const exportPDF = async () => {
  setStatus('')
  try {
    const [{ default: jsPDF }, { default: autoTable }] = await Promise.all([
      import('jspdf'),
      import('jspdf-autotable'),
    ])
    const kitsMap = new Map(kits.map(k => [k.id, k]))
    const rows = filtered.map(r => {
      const estimated = (r.items || []).reduce((sum, it) => {
        const price = it.pricePerDay != null ? Number(it.pricePerDay) : Number(kitsMap.get(it.kitId)?.price || 0)
        return sum + (Number(r.days || 0) * price * (Number(it.quantity) || 1))
      }, 0)
      return {
        Locatário: r.tenantName,
        Condomínio: r.condoName,
        Apartamento: r.aptNumber,
        Telefone: r.phone,
        Itens: (r.items || []).map(it => `${kitsMap.get(it.kitId)?.title || it.title} x${it.quantity}`).join('; '),
        Entrega: formatDateBR(r.deliveryDate),
        Devolução: formatDateBR(r.returnDate),
        Diárias: r.days,
        ValorEstimado: formatCurrencyBR(estimated),
        Status: r.status,
      }
    })
    const doc = new jsPDF()
    doc.setFontSize(14)
    doc.text('Relatório de Aluguéis', 14, 16)
    doc.setFontSize(10)
    autoTable(doc, {
      startY: 22,
      head: [['Locatário', 'Condomínio', 'Apto', 'Telefone', 'Itens', 'Entrega', 'Devolução', 'Diárias', 'Valor Estimado', 'Status']],
      body: rows.map(r => [r.Locatário, r.Condomínio, r.Apartamento, r.Telefone, r.Itens, r.Entrega, r.Devolução, String(r.Diárias || 0), r.ValorEstimado, r.Status]),
      styles: { fontSize: 9 },
      columnStyles: { 4: { cellWidth: 60 } },
      theme: 'grid',
    })
    doc.save(`alugueis-${Date.now()}.pdf`)
    setStatus('success: PDF gerado com sucesso')
  } catch (err) {
    console.error('Falha ao exportar PDF:', err)
    setStatus('error: Falha ao exportar PDF')
  }
}

const RentalFormFields = () => (
  <form onSubmit={handleSubmit(onSubmit)} className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-4">
    <input className="border rounded p-2" placeholder="Nome completo do locatário" {...register('tenantName')} value={form.tenantName} onChange={(e) => { const v = e.target.value; setForm(f => ({ ...f, tenantName: v })); setValue('tenantName', v) }} />
    {errors.tenantName && <p className="text-xs text-accent">{errors.tenantName.message}</p>}
    <input className="border rounded p-2" placeholder="Nome do condomínio" list="condoList" {...register('condoName')} value={form.condoName} onChange={(e) => { const v = e.target.value; setForm(f => ({ ...f, condoName: v })); setValue('condoName', v) }} />
    {errors.condoName && <p className="text-xs text-accent">{errors.condoName.message}</p>}
    <input className="border rounded p-2" placeholder="Número do apartamento" list="aptList" {...register('aptNumber')} value={form.aptNumber} onChange={(e) => { const v = e.target.value; setForm(f => ({ ...f, aptNumber: v })); setValue('aptNumber', v) }} />
    {errors.aptNumber && <p className="text-xs text-accent">{errors.aptNumber.message}</p>}
    <input className="border rounded p-2" placeholder="Telefone para contato" {...register('phone')} value={phoneMask} onChange={(e) => { onPhoneChange(e); const v = formatPhoneBR(e.target.value); setForm(f => ({ ...f, phone: v })); setValue('phone', v) }} />
    {errors.phone && <p className="text-xs text-accent">{errors.phone.message}</p>}
    <div>
      <label className="block text-sm">Check-in (Entrega)</label>
      <input type="date" lang="pt-BR" className="border rounded p-2 w-full" {...register('deliveryDate')} value={form.deliveryDate} onChange={(e) => { const v = e.target.value; setForm(f => ({ ...f, deliveryDate: v })); setValue('deliveryDate', v) }} />
      {errors.deliveryDate && <p className="text-xs text-accent mt-1">{errors.deliveryDate.message}</p>}
    </div>
    <div>
      <label className="block text-sm">Check-out (Devolução)</label>
      <input type="date" lang="pt-BR" className="border rounded p-2 w-full" {...register('returnDate')} value={form.returnDate} onChange={(e) => { const v = e.target.value; setForm(f => ({ ...f, returnDate: v })); setValue('returnDate', v) }} />
      {errors.returnDate && <p className="text-xs text-accent mt-1">{errors.returnDate.message}</p>}
    </div>

    <RentalItemsList />

    <div className="sm:col-span-2 flex justify-end">
      <button type="submit" disabled={saving} className="btn-upload px-6 py-2 rounded">{saving ? 'Salvando...' : 'Criar'}</button>
    </div>
  </form>
)

const RentalItemsList = () => (
  <div className="sm:col-span-2">
    <div className="flex gap-2 items-end">
      <select className="border rounded p-2" onChange={(e) => addItem(e.target.value)} value="">
        <option value="">Adicionar item (kit)</option>
        {kits.map(k => <option key={k.id} value={k.id}>{k.title} (estoque: {k.stock ?? 0})</option>)}
      </select>
      <label className="ml-auto flex items-center gap-2 text-sm">
        <input type="checkbox" checked={negotiableEnabled} onChange={(e) => setNegotiableEnabled(e.target.checked)} /> Permitir preço negociável por item
      </label>
    </div>
    {errors.items && <p className="text-xs text-accent mt-1">{errors.items.message}</p>}
    {(form.items || []).length > 0 && (
      <ul className="mt-3 space-y-2">
        {form.items.map((it, idx) => (
          <li key={idx} className="grid grid-cols-1 sm:grid-cols-6 gap-2 items-center border rounded p-2 bg-white">
            <span className="sm:col-span-2 font-medium">{it.title} <span className="text-xs text-midnight/60">(estoque: {kits.find(k => k.id === it.kitId)?.stock ?? 0})</span>
              <span className="block text-xs text-midnight/70">Preço/dia: {formatCurrencyBR(it.pricePerDay != null ? it.pricePerDay : (kits.find(k => k.id === it.kitId)?.price || 0))}</span>
            </span>
            <input type="number" min="1"
              {...register(`items.${idx}.quantity`)}
              value={it.quantity}
              onChange={(e) => {
                const v = Math.max(1, parseInt(e.target.value || '1', 10))
                updateItem(idx, { quantity: v })
                setValue(`items.${idx}.quantity`, v)
              }}
              className="border rounded p-1" />
            {errors.items?.[idx]?.quantity && <p className="text-xs text-accent">{errors.items[idx].quantity.message}</p>}
            <input
              {...register(`items.${idx}.desc`)}
              value={it.desc || ''}
              onChange={(e) => {
                const v = e.target.value
                updateItem(idx, { desc: v })
                setValue(`items.${idx}.desc`, v)
              }}
              placeholder="Descrição detalhada" className="border rounded p-1 sm:col-span-2" />
            {errors.items?.[idx]?.desc && <p className="text-xs text-accent">{errors.items[idx].desc.message}</p>}
            {negotiableEnabled && (
              <div className="sm:col-span-6 grid grid-cols-1 sm:grid-cols-6 gap-2 items-center">
                <label className="text-xs sm:col-span-1 flex items-center gap-1">
                  <input type="checkbox"
                    {...register(`items.${idx}.negotiable`)}
                    checked={!!it.negotiable}
                    onChange={(e) => {
                      const checked = e.target.checked
                      const base = (kits.find(k => k.id === it.kitId)?.price || 0)
                      const nextPrice = checked ? (it.pricePerDay ?? base) : base
                      updateItem(idx, { negotiable: checked, pricePerDay: nextPrice })
                      setValue(`items.${idx}.negotiable`, checked)
                      setValue(`items.${idx}.pricePerDay`, nextPrice)
                      if (checked) { setTimeout(() => { priceInputRefs.current[idx]?.focus() }, 0) }
                    }} /> Negociável
                </label>
                <input type="number" step="0.01"
                  {...register(`items.${idx}.pricePerDay`)}
                  disabled={!it.negotiable}
                  value={it.pricePerDay ?? (kits.find(k => k.id === it.kitId)?.price || 0)}
                  onChange={(e) => {
                    const v = parseFloat(e.target.value || '0')
                    updateItem(idx, { pricePerDay: v })
                    setValue(`items.${idx}.pricePerDay`, v)
                  }}
                  ref={(el) => { priceInputRefs.current[idx] = el }}
                  className="border rounded p-1 sm:col-span-2" placeholder="Preço/dia negociado" />
                {errors.items?.[idx]?.pricePerDay && <p className="text-xs text-accent sm:col-span-2">{errors.items[idx].pricePerDay.message}</p>}
                <span className="text-xs text-midnight/60 sm:col-span-3">Preço do kit: {formatCurrencyBR(kits.find(k => k.id === it.kitId)?.price || 0)}</span>
              </div>
            )}
            <button type="button" className="text-accent hover:text-red-600 justify-self-end" onClick={() => removeItem(idx)}><Trash2 size={18} /></button>
          </li>
        ))}
      </ul>
    )}
    {negotiableEnabled && (
      <div className="mt-3">
        <label className="block text-sm font-medium">Observação de auditoria para itens com preço negociável</label>
        <textarea className="w-full border rounded p-2" value={auditNotes} onChange={(e) => setAuditNotes(e.target.value)} placeholder="Descreva justificativas, responsável, contato, etc." />
        <p className="text-xs text-midnight/60 mt-1">Obrigatório quando qualquer item estiver marcado como negociável.</p>
      </div>
    )}
  </div>
)
const RentalSettings = () => (
  <div className="rounded-xl bg-white shadow-sm border p-6 mb-6">
    <h3 className="text-lg font-semibold mb-2">Configurações de Aluguel</h3>
    <div className="flex items-center gap-2 mb-2">
      <input id="chargeWeekend" type="checkbox" className="mr-2" checked={!!settings.chargeOnWeekends} onChange={(e) => setSettings(s => ({ ...s, chargeOnWeekends: e.target.checked }))} />
      <label htmlFor="chargeWeekend" className="text-sm">Cobrar diárias em fins de semana</label>
    </div>
    <div className="mb-2">
      <label className="text-sm font-medium">Feriados (YYYY-MM-DD)</label>
      <ul className="mt-1 flex flex-wrap gap-2">
        {(settings.holidays || []).map((h, idx) => (
          <li key={idx} className="px-2 py-1 border rounded text-sm flex items-center gap-2">
            <span>{h}</span>
            <button className="text-accent" onClick={() => {
              if (confirm(`Remover feriado ${h}?`)) {
                setSettings(s => ({ ...s, holidays: (s.holidays || []).filter((_, i) => i !== idx) }))
              }
            }}>Remover</button>
          </li>
        ))}
      </ul>
      <div className="mt-2 flex items-center gap-2">
        <input type="date" className="border rounded p-1" onChange={(e) => {
          const v = String(e.target.value || '').slice(0, 10)
          if (!v) return
          setSettings(s => ({ ...s, holidays: Array.from(new Set([...(s.holidays || []), v])).sort() }))
        }} />
        <span className="text-xs text-midnight/60">Selecione uma data para adicionar</span>
      </div>
    </div>
    <div className="flex justify-end">
      <button className="px-3 py-2 rounded bg-secondary text-white hover:bg-secondary/90" onClick={async () => {
        try {
          await updateRentalSettings({ chargeOnWeekends: !!settings.chargeOnWeekends, holidays: settings.holidays || [] })
          setStatus('success: Configurações salvas')
        } catch (err) {
          setStatus('error: Falha ao salvar configurações')
        }
      }}>Salvar Configurações</button>
    </div>
    <p className="text-xs text-midnight/60 mt-2">As diárias do formulário acima utilizam estas regras.</p>
  </div>
)

return (
  <section className="mx-auto max-w-6xl px-4 py-8">
    <div className="rounded-xl bg-white shadow-sm border hover:shadow-md transition p-6 mb-8">
      <h2 className="text-xl font-semibold flex items-center gap-2"><PackageCheck className="text-secondary" /> Novo Aluguel</h2>
      <RentalFormFields />
      <p className="mt-2 text-sm text-midnight/70"><CalendarRange size={16} className="inline-block mr-1" /> Diárias calculadas: {days}</p>
      <p className="mt-1 text-sm text-midnight/80">Valor estimado: {formatCurrencyBR(formEstimated)} <span className="text-xs text-midnight/50">(preço por dia vindo do kit)</span></p>
      <datalist id="condoList">
        {Array.from(new Set(rentals.map(r => r.condoName).filter(Boolean))).sort().map(v => (<option key={v} value={v} />))}
      </datalist>
      <datalist id="aptList">
        {Array.from(new Set(rentals.map(r => r.aptNumber).filter(Boolean))).sort().map(v => (<option key={v} value={v} />))}
      </datalist>
      {status && (
        <div className={`mt-3 p-3 rounded border ${status.startsWith('success') ? 'bg-green-50 border-green-300 text-green-700' : status.startsWith('error') ? 'bg-red-50 border-red-300 text-red-700' : 'bg-secondary/10 border-secondary/30 text-secondary'}`}>
          {status.replace(/^(success|error):\s*/, '')}
        </div>
      )}
    </div>

    <RentalSettings />

    <div className="rounded-xl bg-white shadow-sm border p-6 mb-6">
      <div className="flex items-center gap-2 mb-3">
        <Search size={18} /> <input className="border rounded p-2 flex-1" placeholder="Busca avançada" value={q} onChange={(e) => setQ(e.target.value)} />
        <button aria-label="Exportar CSV" onClick={exportCSV} className="px-3 py-2 rounded bg-secondary text-white hover:bg-secondary/90 flex items-center gap-2"><FileDown size={18} /> CSV</button>
        <button aria-label="Exportar XLSX" onClick={exportXLSX} className="px-3 py-2 rounded bg-sunshine text-white hover:bg-sunshine/90 flex items-center gap-2"><FileDown size={18} /> XLSX</button>
        <button aria-label="Exportar PDF" onClick={exportPDF} className="px-3 py-2 rounded bg-leafy text-white hover:bg-leafy/90 flex items-center gap-2"><FileDown size={18} /> PDF</button>
      </div>
      <div className="flex items-center gap-2 mb-3">
        <label className="text-sm">Ordenar por</label>
        <select className="border rounded p-1" value={sortBy} onChange={(e) => setSortBy(e.target.value)}>
          <option value="">Sem ordenação</option>
          <option value="days">Diárias</option>
          <option value="estimated">Valor Estimado</option>
          <option value="status">Status</option>
        </select>
        <select className="border rounded p-1" value={sortDir} onChange={(e) => setSortDir(e.target.value)}>
          <option value="asc">Asc</option>
          <option value="desc">Desc</option>
        </select>
      </div>
      <div className="flex items-center gap-3 text-sm text-midnight/70">
        <Bell size={18} /> Alertas: {pending.length} devoluções pendentes
      </div>
    </div>

    <div className="rounded-xl bg-white shadow-sm border p-6 mb-6">
      <h3 className="text-lg font-semibold mb-2">Configurações de Aluguel</h3>
      <div className="flex items-center gap-2 mb-2">
        <input id="chargeWeekend" type="checkbox" className="mr-2" checked={!!settings.chargeOnWeekends} onChange={(e) => setSettings(s => ({ ...s, chargeOnWeekends: e.target.checked }))} />
        <label htmlFor="chargeWeekend" className="text-sm">Cobrar diárias em fins de semana</label>
      </div>
      <div className="mb-2">
        <label className="text-sm font-medium">Feriados (YYYY-MM-DD)</label>
        <ul className="mt-1 flex flex-wrap gap-2">
          {(settings.holidays || []).map((h, idx) => (
            <li key={idx} className="px-2 py-1 border rounded text-sm flex items-center gap-2">
              <span>{h}</span>
              <button className="text-accent" onClick={() => {
                if (confirm(`Remover feriado ${h}?`)) {
                  setSettings(s => ({ ...s, holidays: (s.holidays || []).filter((_, i) => i !== idx) }))
                }
              }}>Remover</button>
            </li>
          ))}
        </ul>
        <div className="mt-2 flex items-center gap-2">
          <input type="date" className="border rounded p-1" onChange={(e) => {
            const v = String(e.target.value || '').slice(0, 10)
            if (!v) return
            setSettings(s => ({ ...s, holidays: Array.from(new Set([...(s.holidays || []), v])).sort() }))
          }} />
          <span className="text-xs text-midnight/60">Selecione uma data para adicionar</span>
        </div>
      </div>
      <div className="flex justify-end">
        <button className="px-3 py-2 rounded bg-secondary text-white hover:bg-secondary/90" onClick={async () => {
          try {
            await updateRentalSettings({ chargeOnWeekends: !!settings.chargeOnWeekends, holidays: settings.holidays || [] })
            setStatus('success: Configurações salvas')
          } catch (err) {
            setStatus('error: Falha ao salvar configurações')
          }
        }}>Salvar Configurações</button>
      </div>
      <p className="text-xs text-midnight/60 mt-2">As diárias do formulário acima utilizam estas regras.</p>
    </div>

    <div className="rounded-xl bg-white shadow-sm border p-3 mb-2">
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-2 text-sm font-semibold">
        <span className="sm:col-span-2">Locatário</span>
        <button className="text-left flex items-center gap-1" onClick={() => { setSortBy('days'); setSortDir(d => (sortBy === 'days' ? (d === 'asc' ? 'desc' : 'asc') : 'asc')) }}>Diárias {sortBy === 'days' ? (sortDir === 'asc' ? '↑' : '↓') : ''}</button>
        <button className="text-left flex items-center gap-1" onClick={() => { setSortBy('estimated'); setSortDir(d => (sortBy === 'estimated' ? (d === 'asc' ? 'desc' : 'asc') : 'asc')) }}>Valor Estimado {sortBy === 'estimated' ? (sortDir === 'asc' ? '↑' : '↓') : ''}</button>
        <button className="text-left flex items-center gap-1" onClick={() => { setSortBy('status'); setSortDir(d => (sortBy === 'status' ? (d === 'asc' ? 'desc' : 'asc') : 'asc')) }}>Status {sortBy === 'status' ? (sortDir === 'asc' ? '↑' : '↓') : ''}</button>
      </div>
    </div>
    <div className="grid grid-cols-1 gap-3">
      {paged.map(r => (
        <div key={r.id} className="rounded-xl bg-white border p-4 hover:shadow-sm transition">
          <div className="flex items-center justify-between">
            <div>
              <p className="font-semibold">{r.tenantName} - Apto {r.aptNumber} ({r.condoName})</p>
              <p className="text-sm text-midnight/70">Entrega: {formatDateBR(r.deliveryDate)} • Devolução: {formatDateBR(r.returnDate)} • Diárias: {r.days}</p>
              <p className="text-sm text-midnight/80 mt-1">Itens: {(r.items || []).map(it => `${it.title} x${it.quantity}`).join(', ')}</p>
              <p className="text-sm text-midnight/80 mt-1">Valor estimado: {formatCurrencyBR((r.items || []).reduce((sum, it) => {
                const price = it.pricePerDay != null ? Number(it.pricePerDay) : Number(kits.find(k => k.id === it.kitId)?.price || 0)
                return sum + (Number(r.days || 0) * price * (Number(it.quantity) || 1))
              }, 0))}</p>
              {r.audit?.notes && (
                <p className="text-xs text-midnight/60 mt-1">Auditoria: {r.audit.notes}</p>
              )}
            </div>
            <div className="flex gap-2">
              {r.status === 'returned' ? (
                <span className="px-3 py-1 rounded bg-green-100 text-green-700 text-sm flex items-center gap-1"><CheckCircle2 size={16} /> Devolvido</span>
              ) : (
                <button aria-label={`Marcar devolvido para ${r.tenantName}`} className="px-3 py-1 rounded bg-leafy/20 text-leafy hover:bg-leafy/30 flex items-center gap-1" onClick={async () => {
                  try {
                    await markRentalReturned(r.id, r.items)
                    setStatus('success: Aluguel marcado como devolvido')
                  } catch (err) {
                    console.error('Falha ao marcar devolvido:', err)
                    setStatus('error: Falha ao marcar devolvido')
                  }
                }}><PackageOpen size={16} /> Marcar devolvido</button>
              )}
              <button aria-label={`Excluir aluguel de ${r.tenantName}`} className="px-3 py-1 rounded bg-accent/10 text-accent hover:bg-accent/20" onClick={async () => {
                try {
                  const ok = confirm('Confirma a exclusão deste aluguel? Esta ação não pode ser desfeita.')
                  if (!ok) return
                  await deleteRental(r.id)
                  setStatus('success: Aluguel excluído')
                } catch (err) {
                  console.error('Falha ao excluir aluguel:', err)
                  setStatus('error: Falha ao excluir aluguel')
                }
              }}><Trash2 size={16} /> Excluir</button>
            </div>
          </div>
          {r.status === 'active' && r.returnDate <= Date.now() && (
            <div className="mt-2 text-sm text-accent flex items-center gap-1"><AlertTriangle size={16} /> Devolução pendente</div>
          )}
        </div>
      ))}
    </div>
    <div className="flex justify-between items-center mt-4">
      <div className="text-sm text-midnight/70">Página {page + 1} de {totalPages} • Total: {filtered.length}</div>
      <div className="flex gap-2">
        <button className="px-3 py-1 border rounded" disabled={page === 0} onClick={() => setPage(p => Math.max(0, p - 1))}>Anterior</button>
        <button className="px-3 py-1 border rounded" disabled={page + 1 >= totalPages} onClick={() => setPage(p => Math.min(totalPages - 1, p + 1))}>Próxima</button>
      </div>
    </div>
  </section>
)
}