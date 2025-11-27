import { describe, it, expect, vi, beforeEach } from 'vitest'
import { fetchRentalsBetween, getRentalsByUser } from '../../src/firebase/rentals'

// Mock do Firebase
vi.mock('../../src/firebase', () => ({
  db: {},
  auth: {}
}))

vi.mock('firebase/firestore', () => ({
  collection: vi.fn(),
  query: vi.fn(),
  where: vi.fn(),
  orderBy: vi.fn(),
  getDocs: vi.fn(),
  doc: vi.fn(),
  getDoc: vi.fn()
}))

describe('Firebase Rentals Operations', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('fetchRentalsBetween', () => {
    it('fetches rentals within date range', async () => {
      // Mock implementations
      const { getDocs, query, where, orderBy } = await import('firebase/firestore')
      getDocs.mockResolvedValue({
        docs: [
          {
            id: 'rental1',
            data: () => ({
              tenantName: 'João Silva',
              deliveryDate: 1640995200000, // 2022-01-01
              returnDate: 1641081600000, // 2022-01-02
              totalValue: 50.00
            })
          }
        ]
      })
      query.mockReturnValue('mockQuery')
      where.mockReturnValue('mockWhere')
      orderBy.mockReturnValue('mockOrderBy')

      const startMs = 1640995200000 // 2022-01-01
      const endMs = 1641081600000 // 2022-01-02
      const ownerUid = 'owner123'

      const result = await fetchRentalsBetween(startMs, endMs, ownerUid)

      expect(result).toHaveLength(1)
      expect(result[0]).toMatchObject({
        id: 'rental1',
        tenantName: 'João Silva',
        deliveryDate: 1640995200000,
        returnDate: 1641081600000,
        totalValue: 50.00
      })
    })

    it('handles empty results', async () => {
      const { getDocs } = await import('firebase/firestore')
      getDocs.mockResolvedValue({
        docs: []
      })

      const result = await fetchRentalsBetween(1640995200000, 1641081600000)

      expect(result).toHaveLength(0)
    })
  })

  describe('getRentalsByUser', () => {
    it('fetches rentals for specific user', async () => {
      const { getDocs, query, where, orderBy } = await import('firebase/firestore')
      getDocs.mockResolvedValue({
        docs: [
          {
            id: 'userRental1',
            data: () => ({
              userId: 'user123',
              kitTitle: 'Kit Standard',
              status: 'confirmed'
            })
          }
        ]
      })
      query.mockReturnValue('mockQuery')
      where.mockReturnValue('mockWhere')
      orderBy.mockReturnValue('mockOrderBy')

      const result = await getRentalsByUser('user123')

      expect(result).toHaveLength(1)
      expect(result[0]).toMatchObject({
        id: 'userRental1',
        userId: 'user123',
        kitTitle: 'Kit Standard',
        status: 'confirmed'
      })
    })
  })
})