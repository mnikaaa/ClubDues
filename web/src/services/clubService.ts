import { api } from './api'
import type { Club } from '../types/club'

export function getClubs(): Promise<Club[]> {
  return api<Club[]>('/clubs')
}

export function getClub(id: number): Promise<Club> {
  return api<Club>(`/clubs/${id}`)
}

export function createClub(body: {
  name: string
  description: string
  duesAmount: number
}): Promise<Club> {
  return api<Club>('/clubs', { method: 'POST', body })
}
