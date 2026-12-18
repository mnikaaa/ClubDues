export type MembershipStatus = 'PENDING' | 'ACTIVE'

export interface Membership {
  id: number
  userId: number
  clubId: number
  status: MembershipStatus
  joinedAt: string
  user: { id: number; name: string; email: string }
  club: { id: number; name: string; treasurerId: number }
  _count: { payments: number }
}
