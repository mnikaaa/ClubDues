export interface Club {
  id: number
  name: string
  description: string
  duesAmount: number
  treasurerId: number
  treasurer: { id: number; name: string }
  _count: { memberships: number }
}
