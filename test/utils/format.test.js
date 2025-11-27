import { describe, it, expect } from 'vitest'
import { computeDays as computeDaysUtil, formatCurrencyBR, formatDateBR } from '../../src/utils/format.js'

describe('computeDaysUtil', () => {
  const day = 24*60*60*1000
  it('retorna 0 quando datas faltam', () => {
    expect(computeDaysUtil(null, null)).toBe(0)
  })
  it('aplica mínimo quando retorno < entrega', () => {
    const start = Date.UTC(2024,0,10)
    const end = Date.UTC(2024,0,9)
    expect(computeDaysUtil(start, end, { minimumDays: 2 })).toBe(2)
  })
  it('conta dias incluindo ambos extremos', () => {
    const start = Date.UTC(2024,0,1)
    const end = Date.UTC(2024,0,3)
    expect(computeDaysUtil(start, end)).toBe(3)
  })
  it('ignora finais de semana quando configurado', () => {
    const start = Date.UTC(2024,0,5) // 2024-01-05 Fri
    const end = Date.UTC(2024,0,8)   // 2024-01-08 Mon
    expect(computeDaysUtil(start, end, { chargeOnWeekends: false, holidays: [] })).toBe(2) // Fri, Mon
  })
  it('pula feriados listados (YYYY-MM-DD)', () => {
    const start = Date.UTC(2024,11,24) // 2024-12-24 Tue
    const end = Date.UTC(2024,11,26)   // 2024-12-26 Thu
    const rules = { chargeOnWeekends: true, holidays: ['2024-12-25'] }
    expect(computeDaysUtil(start, end, rules)).toBe(2)
  })
  it('garante mínimo de diárias', () => {
    const start = Date.UTC(2024,0,1)
    const end = Date.UTC(2024,0,1)
    expect(computeDaysUtil(start, end, { minimumDays: 2 })).toBe(2)
  })
})

describe('formatCurrencyBR', () => {
  it('formata números em BRL', () => {
    expect(formatCurrencyBR(1234.56)).toMatch(/^R\$\s?1.234,56$/)
  })
  it('lida com valores inválidos', () => {
    expect(formatCurrencyBR('abc')).toMatch(/^R\$\s?0,00$/)
  })
})

describe('formatDateBR', () => {
  it('formata timestamp', () => {
    const ts = new Date(2024,0,1).getTime()
    expect(formatDateBR(ts)).toMatch(/2024/)
  })
  it('formata string de data', () => {
    expect(formatDateBR('2024-06-15')).toMatch(/15\/06\/2024|15\/6\/2024/)
  })
  it('retorna vazio em erro', () => {
    expect(formatDateBR('not-a-date')).toBe('')
  })
})