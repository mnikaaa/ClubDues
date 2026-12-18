<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { RouterLink } from 'vue-router'
import { getMemberships } from '../services/membershipService'
import { getBalances, getPeriods } from '../services/duesService'
import { getPayments } from '../services/paymentService'
import { errorMessage } from '../services/api'
import type { Payment } from '../types/payment'
import { formatDate, money } from '../utils/format'
import StateBox from '../components/StateBox.vue'
import StatusBadge from '../components/StatusBadge.vue'

interface BalanceRow {
  key: string
  clubName: string
  periodName: string
  amount: number
  paid: number
  remaining: number
  status: 'PAID' | 'UNPAID'
}

const loading = ref(true)
const error = ref('')
const payments = ref<Payment[]>([])
const balanceRows = ref<BalanceRow[]>([])
const activeCount = ref(0)

const totalPaid = computed(() => payments.value.reduce((sum, p) => sum + p.amount, 0))
const outstanding = computed(() => balanceRows.value.reduce((sum, r) => sum + r.remaining, 0))

async function load() {
  loading.value = true
  error.value = ''
  try {
    const [mine, paid] = await Promise.all([getMemberships(), getPayments()])
    const active = mine.filter((m) => m.status === 'ACTIVE')
    const rows: BalanceRow[] = []
    for (const m of active) {
      const periods = await getPeriods(m.clubId)
      for (const p of periods) {
        const list = await getBalances(p.id)
        const b = list.find((x) => x.membershipId === m.id)
        if (b) {
          rows.push({
            key: `${m.id}-${p.id}`,
            clubName: m.club.name,
            periodName: p.name,
            amount: b.amount,
            paid: b.paid,
            remaining: b.remaining,
            status: b.status,
          })
        }
      }
    }
    payments.value = paid
    balanceRows.value = rows
    activeCount.value = active.length
  } catch (e) {
    error.value = errorMessage(e)
  } finally {
    loading.value = false
  }
}

onMounted(load)
</script>

<template>
  <div class="page-head">
    <div>
      <h1>My payments</h1>
      <p class="sub">Everything you have paid so far, and what you still owe.</p>
    </div>
  </div>

  <StateBox v-if="loading" kind="loading" title="Loading your payments..." />
  <StateBox
    v-else-if="error"
    kind="error"
    title="Couldn't load your payments"
    :text="error"
    @retry="load"
  />
  <StateBox
    v-else-if="payments.length === 0 && balanceRows.length === 0"
    kind="empty"
    title="No payments yet"
    text="Join a club and your payments and balances will show up here."
  >
    <RouterLink to="/clubs" class="btn">Browse clubs</RouterLink>
  </StateBox>

  <template v-else>
    <div class="stats">
      <div class="stat accent">
        <div class="stat-label">Total paid</div>
        <div class="stat-value">{{ money(totalPaid) }}</div>
      </div>
      <div class="stat">
        <div class="stat-label">Active clubs</div>
        <div class="stat-value">{{ activeCount }}</div>
      </div>
      <div class="stat">
        <div class="stat-label">Still owed</div>
        <div class="stat-value">{{ money(outstanding) }}</div>
      </div>
    </div>

    <h2>Balance per dues period</h2>
    <div class="table-wrap">
      <table class="data">
        <thead>
          <tr>
            <th>Club</th>
            <th>Period</th>
            <th>Due</th>
            <th>Paid</th>
            <th>Remaining</th>
            <th>Status</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="r in balanceRows" :key="r.key">
            <td>{{ r.clubName }}</td>
            <td>{{ r.periodName }}</td>
            <td>{{ money(r.amount) }}</td>
            <td>{{ money(r.paid) }}</td>
            <td>{{ money(r.remaining) }}</td>
            <td><StatusBadge :status="r.status" /></td>
          </tr>
          <tr v-if="balanceRows.length === 0">
            <td colspan="6" class="empty-row">No dues periods yet.</td>
          </tr>
        </tbody>
      </table>
    </div>

    <h2>Payment history</h2>
    <div class="table-wrap">
      <table class="data">
        <thead>
          <tr>
            <th>Club</th>
            <th>Period</th>
            <th>Amount</th>
            <th>Date</th>
            <th>Note</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="p in payments" :key="p.id">
            <td>{{ p.membership.club.name }}</td>
            <td>{{ p.duesPeriod.name }}</td>
            <td>{{ money(p.amount) }}</td>
            <td>{{ formatDate(p.paidAt) }}</td>
            <td>{{ p.note ?? '-' }}</td>
          </tr>
          <tr v-if="payments.length === 0">
            <td colspan="5" class="empty-row">No payments recorded yet.</td>
          </tr>
        </tbody>
      </table>
    </div>
  </template>
</template>
