import type { MembershipStatus } from './membership'

export interface Page<T> {
  data: T[]
  total: number
  page: number
  limit: number
  totalPages: number
}

export interface ClubMemberRow {
  membershipId: number
  membershipStatus: MembershipStatus
  user: { id: number; name: string; email: string }
  balance: {
    amount: number
    paid: number
    remaining: number
    status: 'PAID' | 'UNPAID'
  } | null
}

export interface MembersSummary {
  active: number
  paid: number
  unpaid: number
  collected: number
}

export interface ClubMembersPage extends Page<ClubMemberRow> {
  summary: MembersSummary
}