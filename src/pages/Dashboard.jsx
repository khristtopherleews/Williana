import { useEffect, useMemo, useState, memo, lazy, Suspense } from 'react'
import { auth, onAuthStateChanged } from '../firebase'
import { getMostRentedKits, fetchRentalsBetween } from '../firebase/rentals'
import { fetchKitsOnce } from '../firebase/kits'
import { 
  TrendingUp, 
  DollarSign, 
  Package, 
  Award,
  Calendar,
  ArrowUp,
  ArrowDown,
  Minus,
  ChevronDown,
  ChevronUp
} from 'lucide-react'

const Bar = lazy(() => import('react-chartjs-2').then(module => ({ default: module.Bar })))
const Line = lazy(() => import('react-chartjs-2').then(module => ({ default: module.Line })))
const Doughnut = lazy(() => import('react-chartjs-2').then(module => ({ default: module.Doughnut })))

// Lazy load Chart.js registration
const ChartJS = lazy(() => import('chart.js').then(module => {
  const {
    CategoryScale,
    LinearScale,
    BarElement,
    LineElement,
    PointElement,
    ArcElement,
    Title,
    Tooltip,
    Legend,
  } = module
  module.Chart.register(
    CategoryScale,
    LinearScale,
    BarElement,
    LineElement,
    PointElement,
    ArcElement,
    Title,
    Tooltip,
    Legend
  )
  return { default: module.Chart }
}))

function Dashboard() {
  const [start, setStart] = useState(() => new Date(Date.now()-30*86400000).toISOString().slice(0,10))
  const [end, setEnd] = useState(() => new Date().toISOString().slice(0,10))
  const [data, setData] = useState([])
  const [kitsMap, setKitsMap] = useState(new Map())
  const [rentals, setRentals] = useState([])
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [expandedSection, setExpandedSection] = useState('overview')

  // Carregar kits com cache
  useEffect(()=>{ 
    (async ()=>{
      const cachedKits = localStorage.getItem('cachedKits')
      const cacheTime = localStorage.getItem('cachedKitsTime')
      const now = Date.now()
      
      if (cachedKits && cacheTime && (now - parseInt(cacheTime)) < 3600000) { // 1 hora
        setKitsMap(new Map(JSON.parse(cachedKits)))
      } else {
        const kits = await fetchKitsOnce()
        setKitsMap(new Map(kits.map(k=>[k.id,k])))
        localStorage.setItem('cachedKits', JSON.stringify(kits.map(k=>[k.id,k])))
        localStorage.setItem('cachedKitsTime', now.toString())
      }
    })() 
  }, [])

  // Auth
  useEffect(()=>{
    const unsub = onAuthStateChanged(auth, (u)=>setUser(u))
    return ()=>unsub()
  },[])

  // Carregar dados
  const load = async () => {
    setLoading(true)
    setError(null)
    try {
      const s = new Date(start).getTime()
      const e = new Date(end).getTime()
      const ownerUid = user?.uid || null
      const [ranking, rs] = await Promise.all([
        getMostRentedKits(s, e, ownerUid),
        fetchRentalsBetween(s, e, ownerUid)
      ])
      setData(ranking)
      setRentals(rs)
    } catch (err) {
      console.error('Erro ao carregar dashboard:', err)
      setError(err?.message || 'Erro ao carregar dados do dashboard')
    } finally {
      setLoading(false)
    }
  }

  useEffect(()=>{ 
    if (user) {
      load()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, start, end])

  // ==================== CÁLCULOS ====================

  // Receita total
  const totalRevenue = useMemo(() => {
    let total = 0
    for (const r of rentals) {
      const days = Number(r.days || 0)
      for (const it of (r.items || [])) {
        const pricePerDay = it.pricePerDay != null ? Number(it.pricePerDay) : Number(kitsMap.get(it.kitId)?.price || 0)
        total += days * pricePerDay * (Number(it.quantity)||1)
      }
    }
    return total
  }, [rentals, kitsMap])

  // Total de comissões pagas
  const totalCommissions = useMemo(() => {
    return rentals.reduce((sum, r) => sum + (Number(r.commissionValue) || 0), 0)
  }, [rentals])

  // Receita líquida (após comissões)
  const netRevenue = useMemo(() => {
    return totalRevenue - totalCommissions
  }, [totalRevenue, totalCommissions])

  // Total de itens alugados
  const totalItems = useMemo(() => {
    return rentals.reduce((sum,r)=>sum+(r.items||[]).reduce((s,it)=>s+(Number(it.quantity)||1),0),0)
  }, [rentals])

  // Ticket médio
  const averageTicket = useMemo(() => {
    return rentals.length > 0 ? totalRevenue / rentals.length : 0
  }, [totalRevenue, rentals.length])

  // Dias médios de locação
  const averageDays = useMemo(() => {
    const total = rentals.reduce((sum, r) => sum + (Number(r.days) || 0), 0)
    return rentals.length > 0 ? total / rentals.length : 0
  }, [rentals])

  // Comparativo com período anterior
  const previousPeriodStats = useMemo(() => {
    const revenueChange = 0 // Seria necessário calcular período anterior
    return { revenueChange, rentalsChange: 0 }
  }, [])

  // Evolução mensal (últimos 6 meses)
  const monthlyEvolution = useMemo(() => {
    const months = []
    const revenues = []
    const quantities = []
    
    for (let i = 5; i >= 0; i--) {
      const date = new Date()
      date.setMonth(date.getMonth() - i)
      const monthName = date.toLocaleDateString('pt-BR', { month: 'short' })
      months.push(monthName)
      
      // Filtrar aluguéis deste mês
      const monthStart = new Date(date.getFullYear(), date.getMonth(), 1).getTime()
      const monthEnd = new Date(date.getFullYear(), date.getMonth() + 1, 0, 23, 59, 59).getTime()
      
      const monthRentals = rentals.filter(r => 
        r.deliveryDate >= monthStart && r.deliveryDate <= monthEnd
      )
      
      let monthRevenue = 0
      for (const r of monthRentals) {
        const days = Number(r.days || 0)
        for (const it of (r.items || [])) {
          const pricePerDay = it.pricePerDay != null ? Number(it.pricePerDay) : Number(kitsMap.get(it.kitId)?.price || 0)
          monthRevenue += days * pricePerDay * (Number(it.quantity)||1)
        }
      }
      
      revenues.push(monthRevenue)
      quantities.push(monthRentals.length)
    }
    
    return { months, revenues, quantities }
  }, [rentals, kitsMap])

  // Aluguéis por categoria
  const categoryStats = useMemo(() => {
    const map = new Map()
    for (const d of data) {
      const cat = (kitsMap.get(d.kitId)?.category || 'Sem categoria')
      const current = map.get(cat) || { count: 0, revenue: 0 }
      map.set(cat, {
        count: current.count + d.count,
        revenue: current.revenue + (d.count * (kitsMap.get(d.kitId)?.price || 0))
      })
    }
    return Array.from(map.entries()).map(([name, stats]) => ({
      name,
      ...stats
    })).sort((a, b) => b.revenue - a.revenue)
  }, [data, kitsMap])

  // Top 5 kits mais lucrativos
  const topKitsByRevenue = useMemo(() => {
    const kitRevenue = new Map()
    
    for (const r of rentals) {
      const days = Number(r.days || 0)
      for (const it of (r.items || [])) {
        const kitId = it.kitId
        const pricePerDay = it.pricePerDay != null ? Number(it.pricePerDay) : Number(kitsMap.get(kitId)?.price || 0)
        const revenue = days * pricePerDay * (Number(it.quantity)||1)
        
        kitRevenue.set(kitId, (kitRevenue.get(kitId) || 0) + revenue)
      }
    }
    
    return Array.from(kitRevenue.entries())
      .map(([kitId, revenue]) => ({
        id: kitId,
        title: kitsMap.get(kitId)?.title || 'Kit desconhecido',
        revenue
      }))
      .sort((a, b) => b.revenue - a.revenue)
      .slice(0, 5)
  }, [rentals, kitsMap])

  // Comissões por parceiro
  const commissionsByPartner = useMemo(() => {
    const partnerCommissions = new Map()
    
    for (const r of rentals) {
      if (r.partnerCode && r.commissionValue) {
        const current = partnerCommissions.get(r.partnerCode) || { 
          name: r.partnerName || r.partnerCode, 
          total: 0, 
          count: 0 
        }
        partnerCommissions.set(r.partnerCode, {
          name: current.name,
          total: current.total + Number(r.commissionValue),
          count: current.count + 1
        })
      }
    }
    
    return Array.from(partnerCommissions.entries())
      .map(([code, stats]) => ({ code, ...stats }))
      .sort((a, b) => b.total - a.total)
  }, [rentals])

  // ==================== GRÁFICOS ====================

  const kitsChart = useMemo(()=>{
    const labels = data.slice(0, 10).map(d=>kitsMap.get(d.kitId)?.title || d.kitId)
    const counts = data.slice(0, 10).map(d=>d.count)
    return {
      labels,
      datasets: [{ 
        label: 'Quantidade', 
        data: counts, 
        backgroundColor: '#06b6d4',
        borderRadius: 8
      }]
    }
  }, [data, kitsMap])

  const revenueEvolutionChart = useMemo(() => ({
    labels: monthlyEvolution.months,
    datasets: [
      {
        label: 'Receita (R$)',
        data: monthlyEvolution.revenues,
        borderColor: '#7c3aed',
        backgroundColor: 'rgba(124, 58, 237, 0.1)',
        tension: 0.4,
        fill: true
      },
      {
        label: 'Quantidade',
        data: monthlyEvolution.quantities,
        borderColor: '#06b6d4',
        backgroundColor: 'rgba(6, 182, 212, 0.1)',
        tension: 0.4,
        fill: true,
        yAxisID: 'y1'
      }
    ]
  }), [monthlyEvolution])

  const categoryChart = useMemo(() => ({
    labels: categoryStats.map(c => c.name),
    datasets: [{ 
      data: categoryStats.map(c => c.revenue),
      backgroundColor: [
        '#7c3aed',
        '#06b6d4',
        '#22c55e',
        '#f59e0b',
        '#ef4444',
        '#8b5cf6',
        '#10b981'
      ]
    }]
  }), [categoryStats])

  const commissionChart = useMemo(() => ({
    labels: commissionsByPartner.slice(0, 5).map(p => p.name),
    datasets: [{
      label: 'Comissões (R$)',
      data: commissionsByPartner.slice(0, 5).map(p => p.total),
      backgroundColor: '#22c55e',
      borderRadius: 8
    }]
  }), [commissionsByPartner])

  // ==================== COMPONENTES ====================

  const StatCard = ({ icon, title, value, subtitle, trend, color = 'blue' }) => {
    const Icon = icon
    const colors = {
      blue: 'bg-blue-50 text-blue-600',
      green: 'bg-green-50 text-green-600',
      purple: 'bg-purple-50 text-purple-600',
      orange: 'bg-orange-50 text-orange-600',
    }

    return (
      <div className="bg-white rounded-xl p-4 sm:p-6 shadow-sm border">
        <div className="flex items-start justify-between mb-3">
          <div className={`p-2 sm:p-3 rounded-lg ${colors[color]}`}>
            <Icon className="w-5 h-5 sm:w-6 sm:h-6" />
          </div>
          {trend !== undefined && (
            <div className={`flex items-center gap-1 text-xs sm:text-sm ${
              trend > 0 ? 'text-green-600' : trend < 0 ? 'text-red-600' : 'text-gray-500'
            }`}>
              {trend > 0 ? <ArrowUp className="w-3 h-3 sm:w-4 sm:h-4" /> : 
               trend < 0 ? <ArrowDown className="w-3 h-3 sm:w-4 sm:h-4" /> : 
               <Minus className="w-3 h-3 sm:w-4 sm:h-4" />}
              <span className="font-semibold">{Math.abs(trend).toFixed(1)}%</span>
            </div>
          )}
        </div>
        <h3 className="text-xs sm:text-sm text-gray-600 mb-1">{title}</h3>
        <p className="text-xl sm:text-2xl lg:text-3xl font-bold text-gray-900 mb-1">{value}</p>
        {subtitle && <p className="text-xs sm:text-sm text-gray-500">{subtitle}</p>}
      </div>
    )
  }

  const Section = ({ id, title, children }) => {
    const isOpen = expandedSection === id
    return (
      <div className="bg-white rounded-xl shadow-sm border overflow-hidden">
        <button
          onClick={() => setExpandedSection(isOpen ? null : id)}
          className="w-full px-4 sm:px-6 py-4 flex items-center justify-between hover:bg-gray-50 transition"
        >
          <h3 className="text-base sm:text-lg font-semibold text-gray-900">{title}</h3>
          {isOpen ? <ChevronUp className="w-5 h-5" /> : <ChevronDown className="w-5 h-5" />}
        </button>
        {isOpen && <div className="px-4 sm:px-6 py-4 border-t">{children}</div>}
      </div>
    )
  }

  // ==================== RENDER ====================

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
          <p className="text-gray-600">Carregando dashboard...</p>
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="max-w-lg w-full bg-white border border-red-200 rounded-lg p-6 text-center shadow-sm">
          <p className="text-red-600 font-medium mb-2">Não foi possível carregar o dashboard</p>
          <p className="text-sm text-gray-600 break-words mb-4">{String(error)}</p>
          <div className="flex items-center justify-center gap-3">
            <button onClick={load} className="px-4 py-2 rounded-lg bg-primary text-white hover:bg-primary/90">Tentar novamente</button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <section className="mx-auto max-w-7xl px-3 sm:px-4 py-4 sm:py-8">
      {/* Header */}
      <div className="mb-6 sm:mb-8">
        <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 mb-2">Dashboard</h1>
        <p className="text-sm sm:text-base text-gray-600">Visão completa do seu negócio</p>
      </div>

      {/* Filtros */}
      <div className="bg-white rounded-xl shadow-sm border p-4 sm:p-6 mb-6">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4">
          <div>
            <label className="block text-xs sm:text-sm font-medium text-gray-700 mb-1 sm:mb-2">
              Data inicial
            </label>
            <input 
              type="date" 
              value={start} 
              onChange={(e)=>setStart(e.target.value)} 
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm sm:text-base focus:ring-2 focus:ring-primary focus:border-transparent" 
            />
          </div>
          <div>
            <label className="block text-xs sm:text-sm font-medium text-gray-700 mb-1 sm:mb-2">
              Data final
            </label>
            <input 
              type="date" 
              value={end} 
              onChange={(e)=>setEnd(e.target.value)} 
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm sm:text-base focus:ring-2 focus:ring-primary focus:border-transparent" 
            />
          </div>
          <div className="flex items-end">
            <button 
              onClick={load}
              className="w-full px-4 py-2 rounded-lg bg-primary text-white hover:bg-primary/90 transition font-medium text-sm sm:text-base"
            >
              Aplicar filtros
            </button>
          </div>
        </div>
      </div>

      {/* Cards de Estatísticas */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 mb-6">
        <StatCard
          icon={DollarSign}
          title="Receita Total"
          value={`R$ ${totalRevenue.toFixed(2)}`}
          subtitle={`Líquida: R$ ${netRevenue.toFixed(2)}`}
          trend={previousPeriodStats.revenueChange}
          color="green"
        />
        <StatCard
          icon={Package}
          title="Total de Aluguéis"
          value={rentals.length}
          subtitle={`${totalItems} itens alugados`}
          color="blue"
        />
        <StatCard
          icon={TrendingUp}
          title="Ticket Médio"
          value={`R$ ${averageTicket.toFixed(2)}`}
          subtitle={`${averageDays.toFixed(1)} dias em média`}
          color="purple"
        />
        <StatCard
          icon={Award}
          title="Comissões Pagas"
          value={`R$ ${totalCommissions.toFixed(2)}`}
          subtitle={`${commissionsByPartner.length} parceiros`}
          color="orange"
        />
      </div>

      {/* Seções Expansíveis */}
      <div className="space-y-4">
        {/* Visão Geral */}
        <Section id="overview" title="📊 Visão Geral">
          <div className="space-y-6">
            <div>
              <h4 className="text-sm font-semibold text-gray-700 mb-3">Resumo Financeiro</h4>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="bg-gray-50 rounded-lg p-4">
                  <p className="text-xs text-gray-600 mb-1">Receita Bruta</p>
                  <p className="text-xl font-bold text-gray-900">R$ {totalRevenue.toFixed(2)}</p>
                </div>
                <div className="bg-gray-50 rounded-lg p-4">
                  <p className="text-xs text-gray-600 mb-1">Comissões</p>
                  <p className="text-xl font-bold text-orange-600">- R$ {totalCommissions.toFixed(2)}</p>
                </div>
                <div className="bg-primary/10 rounded-lg p-4">
                  <p className="text-xs text-primary mb-1">Receita Líquida</p>
                  <p className="text-xl font-bold text-primary">R$ {netRevenue.toFixed(2)}</p>
                </div>
              </div>
            </div>

            <div>
              <h4 className="text-sm font-semibold text-gray-700 mb-3">Métricas Operacionais</h4>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="text-center p-3 bg-gray-50 rounded-lg">
                  <p className="text-2xl font-bold text-gray-900">{rentals.length}</p>
                  <p className="text-xs text-gray-600">Aluguéis</p>
                </div>
                <div className="text-center p-3 bg-gray-50 rounded-lg">
                  <p className="text-2xl font-bold text-gray-900">{totalItems}</p>
                  <p className="text-xs text-gray-600">Itens</p>
                </div>
                <div className="text-center p-3 bg-gray-50 rounded-lg">
                  <p className="text-2xl font-bold text-gray-900">{averageDays.toFixed(1)}</p>
                  <p className="text-xs text-gray-600">Dias médios</p>
                </div>
                <div className="text-center p-3 bg-gray-50 rounded-lg">
                  <p className="text-2xl font-bold text-gray-900">R$ {averageTicket.toFixed(0)}</p>
                  <p className="text-xs text-gray-600">Ticket médio</p>
                </div>
              </div>
            </div>
          </div>
        </Section>

        {/* Evolução Temporal */}
        <Section id="evolution" title="📈 Evolução Temporal">
          <div className="h-64 sm:h-80">
            <Suspense fallback={<div className="flex justify-center items-center h-full"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500"></div></div>}>
              <Line 
                data={revenueEvolutionChart} 
                options={{ 
                  responsive: true, 
                  maintainAspectRatio: false,
                  interaction: { mode: 'index', intersect: false },
                  plugins: { 
                    legend: { position: 'top' },
                    title: { display: true, text: 'Evolução nos últimos 6 meses' }
                  },
                  scales: {
                    y: { type: 'linear', display: true, position: 'left' },
                    y1: { type: 'linear', display: true, position: 'right', grid: { drawOnChartArea: false } }
                  }
                }} 
              />
            </Suspense>
          </div>
        </Section>

        {/* Kits Mais Alugados */}
        <Section id="kits" title="📦 Kits Mais Alugados">
          <div className="space-y-6">
            <div className="h-64 sm:h-80">
              <Suspense fallback={<div className="flex justify-center items-center h-full"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500"></div></div>}>
                <Bar 
                  data={kitsChart} 
                  options={{ 
                    responsive: true, 
                    maintainAspectRatio: false,
                    plugins: { 
                      legend: { display: false },
                      title: { display: true, text: 'Top 10 kits por quantidade' }
                    }
                  }} 
                />
              </Suspense>
            </div>

            <div>
              <h4 className="text-sm font-semibold text-gray-700 mb-3">Top 5 Kits Mais Lucrativos</h4>
              <div className="space-y-2">
                {topKitsByRevenue.map((kit, idx) => (
                  <div key={kit.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                    <div className="flex items-center gap-3">
                      <span className="text-xl font-bold text-gray-400">#{idx + 1}</span>
                      <span className="text-sm font-medium text-gray-900">{kit.title}</span>
                    </div>
                    <span className="text-sm font-bold text-green-600">R$ {kit.revenue.toFixed(2)}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </Section>

        {/* Categorias */}
        <Section id="categories" title="🏷️ Análise por Categoria">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="h-64 sm:h-80 flex items-center justify-center">
              <div className="w-full max-w-sm">
                <Suspense fallback={<div className="flex justify-center items-center h-full"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500"></div></div>}>
                  <Doughnut 
                    data={categoryChart} 
                    options={{ 
                      responsive: true,
                      maintainAspectRatio: true,
                      plugins: { 
                        legend: { position: 'bottom' },
                        title: { display: true, text: 'Receita por categoria' }
                      }
                    }} 
                  />
                </Suspense>
              </div>
            </div>

            <div>
              <h4 className="text-sm font-semibold text-gray-700 mb-3">Detalhamento</h4>
              <div className="space-y-2">
                {categoryStats.map((cat, idx) => (
                  <div key={idx} className="p-3 bg-gray-50 rounded-lg">
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-sm font-medium text-gray-900">{cat.name}</span>
                      <span className="text-sm font-bold text-primary">R$ {cat.revenue.toFixed(2)}</span>
                    </div>
                    <div className="flex items-center justify-between text-xs text-gray-600">
                      <span>{cat.count} aluguéis</span>
                      <span>{totalRevenue > 0 ? ((cat.revenue / totalRevenue) * 100).toFixed(1) : 0}% do total</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </Section>

        {/* Comissões */}
        {commissionsByPartner.length > 0 && (
          <Section id="commissions" title="💰 Comissões de Parceiros">
            <div className="space-y-6">
              <div className="h-64 sm:h-80">
                <Suspense fallback={<div className="flex justify-center items-center h-full"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500"></div></div>}>
                  <Bar 
                    data={commissionChart} 
                    options={{ 
                      responsive: true, 
                      maintainAspectRatio: false,
                      plugins: { 
                        legend: { display: false },
                        title: { display: true, text: 'Top 5 parceiros por comissão' }
                      }
                    }} 
                  />
                </Suspense>
              </div>

              <div>
                <h4 className="text-sm font-semibold text-gray-700 mb-3">Todas as Comissões</h4>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead className="bg-gray-50">
                      <tr>
                        <th className="px-4 py-2 text-left font-semibold text-gray-700">Parceiro</th>
                        <th className="px-4 py-2 text-center font-semibold text-gray-700">Indicações</th>
                        <th className="px-4 py-2 text-right font-semibold text-gray-700">Total Comissão</th>
                        <th className="px-4 py-2 text-right font-semibold text-gray-700">Média</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y">
                      {commissionsByPartner.map((partner, idx) => (
                        <tr key={idx} className="hover:bg-gray-50">
                          <td className="px-4 py-3">
                            <div>
                              <p className="font-medium text-gray-900">{partner.name}</p>
                              <p className="text-xs text-gray-500">{partner.code}</p>
                            </div>
                          </td>
                          <td className="px-4 py-3 text-center text-gray-900">{partner.count}</td>
                          <td className="px-4 py-3 text-right font-semibold text-green-600">
                            R$ {partner.total.toFixed(2)}
                          </td>
                          <td className="px-4 py-3 text-right text-gray-600">
                            R$ {(partner.total / partner.count).toFixed(2)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                    <tfoot className="bg-gray-50 font-semibold">
                      <tr>
                        <td className="px-4 py-3 text-gray-900">TOTAL</td>
                        <td className="px-4 py-3 text-center text-gray-900">
                          {commissionsByPartner.reduce((sum, p) => sum + p.count, 0)}
                        </td>
                        <td className="px-4 py-3 text-right text-green-600">
                          R$ {totalCommissions.toFixed(2)}
                        </td>
                        <td className="px-4 py-3"></td>
                      </tr>
                    </tfoot>
                  </table>
                </div>
              </div>
            </div>
          </Section>
        )}

        {/* Lista Detalhada de Aluguéis */}
        <Section id="rentals" title="📋 Aluguéis Detalhados">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-3 py-2 text-left font-semibold text-gray-700">Data</th>
                  <th className="px-3 py-2 text-left font-semibold text-gray-700">Cliente</th>
                  <th className="px-3 py-2 text-left font-semibold text-gray-700">Itens</th>
                  <th className="px-3 py-2 text-center font-semibold text-gray-700">Dias</th>
                  <th className="px-3 py-2 text-right font-semibold text-gray-700">Valor</th>
                  <th className="px-3 py-2 text-right font-semibold text-gray-700">Comissão</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {rentals.map((rental, idx) => {
                  const rentalValue = rental.items.reduce((sum, it) => {
                    const pricePerDay = it.pricePerDay != null ? Number(it.pricePerDay) : Number(kitsMap.get(it.kitId)?.price || 0)
                    return sum + (rental.days * pricePerDay * (Number(it.quantity)||1))
                  }, 0)
                  
                  return (
                    <tr key={idx} className="hover:bg-gray-50">
                      <td className="px-3 py-3 text-xs text-gray-600">
                        {new Date(rental.deliveryDate).toLocaleDateString('pt-BR')}
                      </td>
                      <td className="px-3 py-3">
                        <div>
                          <p className="font-medium text-gray-900 text-xs">{rental.tenantName}</p>
                          <p className="text-xs text-gray-500">{rental.condoName}</p>
                        </div>
                      </td>
                      <td className="px-3 py-3 text-xs text-gray-600">
                        {rental.items.map(it => it.title).join(', ')}
                      </td>
                      <td className="px-3 py-3 text-center text-gray-900">{rental.days}</td>
                      <td className="px-3 py-3 text-right font-semibold text-gray-900">
                        R$ {rentalValue.toFixed(2)}
                      </td>
                      <td className="px-3 py-3 text-right text-orange-600">
                        {rental.commissionValue ? `R$ ${Number(rental.commissionValue).toFixed(2)}` : '-'}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>

          {rentals.length === 0 && (
            <div className="text-center py-12">
              <Calendar className="w-16 h-16 text-gray-300 mx-auto mb-4" />
              <p className="text-gray-500">Nenhum aluguel encontrado no período selecionado</p>
            </div>
          )}
        </Section>
      </div>
    </section>
  )
}

export default memo(Dashboard)
