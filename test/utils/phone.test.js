import { describe, it, expect } from 'vitest'
import { formatPhoneBR } from '../../src/utils/phone'

describe('formatPhoneBR', () => {
  it('formata 11 dígitos como celular', () => {
    expect(formatPhoneBR('11987654321')).toBe('(11) 98765-4321')
  })
  it('formata 10 dígitos como fixo', () => {
    expect(formatPhoneBR('1134567890')).toBe('(11) 3456-7890')
  })
  it('ignora caracteres não numéricos', () => {
    expect(formatPhoneBR('(11) 98765-4321')).toBe('(11) 98765-4321')
  })
  it('retorna vazio para entrada vazia', () => {
    expect(formatPhoneBR('')).toBe('')
    expect(formatPhoneBR(null)).toBe('')
    expect(formatPhoneBR(undefined)).toBe('')
  })
  it('trunca mais de 11 dígitos', () => {
    expect(formatPhoneBR('11987654321123')).toBe('(11) 98765-4321')
  })
})