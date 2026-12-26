import { api, toQuery } from './api'
import type { Club } from '../types/club'
import type { ClubMembersPage, Page } from '../types/page'

export interface ClubQuery {
  search?: string
  page?: number
  limit?: number
  mine?: boolean
}

export interface MembersQuery {
  periodId?: number
  status?: 'PAID' | 'UNPAID'
  search?: string
  page?: number
  limit?: number
}

export interface ClubInput {
  name: string
  description: string
  duesAmount: number
}

export function getClubs(query: ClubQuery = {}): Promise<Page<Club>> {
  return api<Page<Club>>(`/clubs${toQuery({ ...query })}`)
}

export function getClub(id: number): Promise<Club> {
  return api<Club>(`/clubs/${id}`)
}

export function createClub(body: ClubInput): Promise<Club> {
  return api<Club>('/clubs', { method: 'POST', body })
}

export function updateClub(id: number, body: Partial<ClubInput>): Promise<Club> {
  return api<Club>(`/clubs/${id}`, { method: 'PATCH', body })
}

export function deleteClub(id: number): Promise<void> {
  return api<void>(`/clubs/${id}`, { method: 'DELETE' })
}

export function getClubMembers(clubId: number, query: MembersQuery = {}): Promise<ClubMembersPage> {
  return api<ClubMembersPage>(`/clubs/${clubId}/members${toQuery({ ...query })}`)
}