import { api } from './api'
import type { Membership, MembershipStatus } from '../types/membership'

export function getMemberships(clubId?: number): Promise<Membership[]> {
  return api<Membership[]>(clubId ? `/memberships?clubId=${clubId}` : '/memberships')
}

export function joinClub(clubId: number): Promise<Membership> {
  return api<Membership>('/memberships', { method: 'POST', body: { clubId } })
}

export function setMembershipStatus(id: number, status: MembershipStatus): Promise<Membership> {
  return api<Membership>(`/memberships/${id}`, { method: 'PATCH', body: { status } })
}

export function removeMembership(id: number): Promise<void> {
  return api<void>(`/memberships/${id}`, { method: 'DELETE' })
}
