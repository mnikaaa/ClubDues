export interface DuesPeriod {
  id: number
  clubId: number
  name: string
  amount: number
  startDate: string
  endDate: string
}

export interface Balance {
  membershipId: number
  user: { id: number; name: string }
  amount: number
  paid: number
  remaining: number
  status: 'PAID' | 'UNPAID'
}
