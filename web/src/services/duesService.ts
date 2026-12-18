import { api } from './api'
import type { Balance, DuesPeriod } from '../types/duesPeriod'

export function getPeriods(clubId: number): Promise<DuesPeriod[]> {
  return api<DuesPeriod[]>(`/dues-periods?clubId=${clubId}`)
}

export function createPeriod(body: {
  clubId: number
  name: string
  amount: number
  startDate: string
  endDate: string
}): Promise<DuesPeriod> {
  return api<DuesPeriod>('/dues-periods', { method: 'POST', body })
}

export function getBalances(periodId: number): Promise<Balance[]> {
  return api<Balance[]>(`/dues-periods/${periodId}/balances`)
}
