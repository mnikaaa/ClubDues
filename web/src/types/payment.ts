export interface Payment {
  id: number
  membershipId: number
  duesPeriodId: number
  amount: number
  paidAt: string
  note: string | null
  duesPeriod: { id: number; name: string; amount: number }
  membership: {
    id: number
    userId: number
    club: { id: number; name: string; treasurerId: number }
    user: { id: number; name: string }
  }
}
