import { api } from './api'
import type { Payment } from '../types/payment'

export function getPayments(): Promise<Payment[]> {
  return api<Payment[]>('/payments')
}

export function recordPayment(body: {
  membershipId: number
  duesPeriodId: number
  amount: number
  note?: string
}): Promise<Payment> {
  return api<Payment>('/payments', { method: 'POST', body })
}
