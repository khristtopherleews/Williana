export function formatPhoneBR(value) {
  const digits = String(value || '').replace(/\D/g, '').slice(0, 11)
  const ddd = digits.slice(0, 2)
  const mid = digits.length > 10 ? digits.slice(2, 7) : digits.slice(2, 6)
  const end = digits.length > 10 ? digits.slice(7, 11) : digits.slice(6, 10)
  if (!digits) return ''
  return `(${ddd}) ${mid}${end ? '-' + end : ''}`
}

// Hook opcional: fornece value + onChange para inputs controlados
import { useState, useCallback } from 'react'
export function usePhoneMask(initial = '') {
  const [phone, setPhone] = useState(formatPhoneBR(initial))
  const onChange = useCallback((eOrValue) => {
    const raw = typeof eOrValue === 'string' ? eOrValue : eOrValue?.target?.value
    setPhone(formatPhoneBR(raw))
  }, [])
  return [phone, onChange, setPhone]
}