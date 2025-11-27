// Utilitários centrais para datas e moeda
// - computeDays: calcula diárias considerando fins de semana e feriados
// - formatCurrencyBR: formata valores em BRL
// - formatDateBR: formata data no padrão pt-BR

export function computeDays(deliveryMs, returnMs, rules = { chargeOnWeekends: true, holidays: [], minimumDays: 1 }) {
  if (!deliveryMs || !returnMs) return 0
  const startDate = new Date(deliveryMs)
  const endDate = new Date(returnMs)
  startDate.setHours(0, 0, 0, 0)
  endDate.setHours(0, 0, 0, 0)
  if (endDate.getTime() < startDate.getTime()) return rules.minimumDays || 1
  let count = 0
  const holidays = Array.isArray(rules.holidays) ? rules.holidays : []
  for (let t = startDate.getTime(); t <= endDate.getTime(); t += 86400000) {
    const d = new Date(t)
    const day = d.getDay()
    const ymd = d.toISOString().slice(0, 10)
    const isWeekend = day === 0 || day === 6
    if (isWeekend && !rules.chargeOnWeekends) continue
    if (holidays.includes(ymd)) continue
    count += 1
  }
  return Math.max(rules.minimumDays || 1, count)
}

export function formatCurrencyBR(value) {
  const num = Number(value)
  const safe = Number.isFinite(num) ? num : 0
  try {
    return safe.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
  } catch {
    return `R$ ${safe.toFixed(2)}`
  }
}

export function formatDateBR(value) {
  try {
    let d
    if (typeof value === 'number') {
      d = new Date(value)
    } else if (typeof value === 'string') {
      const m = value.match(/^(\d{4})-(\d{2})-(\d{2})$/)
      if (m) {
        const year = Number(m[1])
        const month = Number(m[2]) - 1
        const day = Number(m[3])
        d = new Date(year, month, day)
      } else {
        d = new Date(value)
      }
    } else if (value instanceof Date) {
      d = new Date(value.getTime())
    } else {
      return ''
    }
    if (isNaN(d.getTime())) return ''
    return d.toLocaleDateString('pt-BR')
  } catch {
    return ''
  }
}