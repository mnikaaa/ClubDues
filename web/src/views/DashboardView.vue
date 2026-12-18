<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { RouterLink, useRoute } from 'vue-router'
import { useAuthStore } from '../stores/auth'
import { getClubs } from '../services/clubService'
import {
  getMemberships,
  removeMembership,
  setMembershipStatus,
} from '../services/membershipService'
import { createPeriod, getBalances, getPeriods } from '../services/duesService'
import { recordPayment } from '../services/paymentService'
import { errorMessage } from '../services/api'
import type { Club } from '../types/club'
import type { Membership } from '../types/membership'
import type { Balance, DuesPeriod } from '../types/duesPeriod'
import { money } from '../utils/format'
import StateBox from '../components/StateBox.vue'
import StatusBadge from '../components/StatusBadge.vue'

interface Row {
  membership: Membership
  balance: Balance | null
}

const PAGE_SIZE = 10

const auth = useAuthStore()
const route = useRoute()

const loading = ref(true)
const error = ref('')
const actionError = ref('')

const myClubs = ref<Club[]>([])
const clubId = ref<number | null>(null)
const periods = ref<DuesPeriod[]>([])
const periodId = ref<number | null>(null)
const memberships = ref<Membership[]>([])
const balances = ref<Balance[]>([])

const search = ref('')
const filter = ref<'ALL' | 'PAID' | 'UNPAID'>('ALL')
const page = ref(1)

const currentClub = computed(() => myClubs.value.find((c) => c.id === clubId.value) ?? null)

const rows = computed<Row[]>(() =>
  memberships.value.map((m) => ({
    membership: m,
    balance: balances.value.find((b) => b.membershipId === m.id) ?? null,
  })),
)

const filteredRows = computed(() => {
  const q = search.value.trim().toLowerCase()
  return rows.value.filter((r) => {
    const nameOk = r.membership.user.name.toLowerCase().includes(q)
    const statusOk = filter.value === 'ALL' || r.balance?.status === filter.value
    return nameOk && statusOk
  })
})

const totalPages = computed(() => Math.max(1, Math.ceil(filteredRows.value.length / PAGE_SIZE)))
const pagedRows = computed(() =>
  filteredRows.value.slice((page.value - 1) * PAGE_SIZE, page.value * PAGE_SIZE),
)

const activeCount = computed(() => memberships.value.filter((m) => m.status === 'ACTIVE').length)
const paidCount = computed(() => balances.value.filter((b) => b.status === 'PAID').length)
const unpaidCount = computed(() => balances.value.filter((b) => b.status === 'UNPAID').length)
const collected = computed(() => balances.value.reduce((sum, b) => sum + b.paid, 0))

watch([search, filter], () => {
  page.value = 1
})

async function loadBalances() {
  balances.value = periodId.value ? await getBalances(periodId.value) : []
}

async function loadClub() {
  if (clubId.value === null) return
  const [ms, ps] = await Promise.all([getMemberships(clubId.value), getPeriods(clubId.value)])
  memberships.value = ms
  periods.value = ps
  if (!ps.some((p) => p.id === periodId.value)) periodId.value = ps.at(-1)?.id ?? null
  await loadBalances()
}

async function init() {
  loading.value = true
  error.value = ''
  try {
    const all = await getClubs()
    myClubs.value = all.filter((c) => c.treasurerId === auth.user?.id)
    const wanted = Number(route.query.club)
    clubId.value = myClubs.value.some((c) => c.id === wanted)
      ? wanted
      : (myClubs.value[0]?.id ?? null)
    await loadClub()
  } catch (e) {
    error.value = errorMessage(e)
  } finally {
    loading.value = false
  }
}

onMounted(init)

async function refresh() {
  actionError.value = ''
  try {
    await loadClub()
  } catch (e) {
    actionError.value = errorMessage(e)
  }
}

async function onClubChange() {
  periodId.value = null
  page.value = 1
  await refresh()
}

async function onPeriodChange() {
  actionError.value = ''
  try {
    await loadBalances()
  } catch (e) {
    actionError.value = errorMessage(e)
  }
}

async function approve(m: Membership) {
  actionError.value = ''
  try {
    await setMembershipStatus(m.id, 'ACTIVE')
    await loadClub()
  } catch (e) {
    actionError.value = errorMessage(e)
  }
}

async function remove(m: Membership) {
  if (!window.confirm(`Remove ${m.user.name} from this club?`)) return
  actionError.value = ''
  try {
    await removeMembership(m.id)
    await loadClub()
  } catch (e) {
    actionError.value = errorMessage(e)
  }
}

// ---- record payment (modal) ----
const payRow = ref<Row | null>(null)
const payAmount = ref('')
const payNote = ref('')
const payError = ref('')
const paying = ref(false)

function openPay(r: Row) {
  payRow.value = r
  payAmount.value = r.balance && r.balance.remaining > 0 ? String(r.balance.remaining) : ''
  payNote.value = ''
  payError.value = ''
}

async function submitPay() {
  const amount = Number(payAmount.value)
  if (!payAmount.value || Number.isNaN(amount) || amount <= 0) {
    payError.value = 'Amount must be a positive number'
    return
  }
  if (!payRow.value || periodId.value === null) return

  paying.value = true
  try {
    await recordPayment({
      membershipId: payRow.value.membership.id,
      duesPeriodId: periodId.value,
      amount,
      note: payNote.value.trim() || undefined,
    })
    payRow.value = null
    await loadBalances()
  } catch (e) {
    payError.value = errorMessage(e)
  } finally {
    paying.value = false
  }
}

// ---- new dues period (form) ----
const showPeriod = ref(false)
const pName = ref('')
const pAmount = ref('')
const pStart = ref('')
const pEnd = ref('')
const pError = ref('')
const pSaving = ref(false)

function openPeriodForm() {
  showPeriod.value = true
  pName.value = ''
  pAmount.value = String(currentClub.value?.duesAmount ?? '')
  pStart.value = ''
  pEnd.value = ''
  pError.value = ''
}

async function submitPeriod() {
  const amount = Number(pAmount.value)
  if (!pName.value.trim()) {
    pError.value = 'Name is required'
    return
  }
  if (!pAmount.value || Number.isNaN(amount) || amount <= 0) {
    pError.value = 'Amount must be a positive number'
    return
  }
  if (!pStart.value || !pEnd.value) {
    pError.value = 'Start and end dates are required'
    return
  }
  if (pEnd.value <= pStart.value) {
    pError.value = 'End date must be after the start date'
    return
  }
  if (clubId.value === null) return

  pSaving.value = true
  try {
    const created = await createPeriod({
      clubId: clubId.value,
      name: pName.value.trim(),
      amount,
      startDate: pStart.value,
      endDate: pEnd.value,
    })
    showPeriod.value = false
    periodId.value = created.id
    await loadClub()
  } catch (e) {
    pError.value = errorMessage(e)
  } finally {
    pSaving.value = false
  }
}
</script>

<template>
  <div class="page-head">
    <div>
      <h1>Treasurer dashboard</h1>
      <p class="sub">Members, dues periods and payments for your clubs.</p>
    </div>
    <RouterLink to="/clubs/new" class="btn">Create club</RouterLink>
  </div>

  <StateBox v-if="loading" kind="loading" title="Loading your dashboard..." />
  <StateBox
    v-else-if="error"
    kind="error"
    title="Couldn't load the dashboard"
    :text="error"
    @retry="init"
  />
  <StateBox
    v-else-if="myClubs.length === 0"
    kind="empty"
    title="You have no clubs yet"
    text="Create your first club to start adding members and dues."
  >
    <RouterLink to="/clubs/new" class="btn">Create club</RouterLink>
  </StateBox>

  <template v-else>
    <div class="toolbar">
      <select v-model.number="clubId" class="input" aria-label="Club" @change="onClubChange">
        <option v-for="c in myClubs" :key="c.id" :value="c.id">{{ c.name }}</option>
      </select>
      <select
        v-model.number="periodId"
        class="input"
        aria-label="Dues period"
        :disabled="periods.length === 0"
        @change="onPeriodChange"
      >
        <option v-if="periods.length === 0" :value="null">No dues period yet</option>
        <option v-for="p in periods" :key="p.id" :value="p.id">
          {{ p.name }} ({{ money(p.amount) }})
        </option>
      </select>
      <button class="btn outline" @click="openPeriodForm">New dues period</button>
    </div>

    <p v-if="actionError" class="err">{{ actionError }}</p>

    <form v-if="showPeriod" class="panel" novalidate @submit.prevent="submitPeriod">
      <h3>New dues period for {{ currentClub?.name }}</h3>
      <div class="form-grid">
        <div>
          <label for="pname">Name</label>
          <input
            id="pname"
            v-model="pName"
            class="input"
            type="text"
            placeholder="Semester 2 2026"
          />
        </div>
        <div>
          <label for="pamount">Amount ($)</label>
          <input id="pamount" v-model="pAmount" class="input" type="text" inputmode="decimal" />
        </div>
        <div>
          <label for="pstart">Start date</label>
          <input id="pstart" v-model="pStart" class="input" type="date" />
        </div>
        <div>
          <label for="pend">End date</label>
          <input id="pend" v-model="pEnd" class="input" type="date" />
        </div>
      </div>
      <p v-if="pError" class="err">{{ pError }}</p>
      <div class="form-actions">
        <button type="button" class="btn outline" @click="showPeriod = false">Cancel</button>
        <button type="submit" class="btn" :disabled="pSaving">
          {{ pSaving ? 'Saving...' : 'Create period' }}
        </button>
      </div>
    </form>

    <div class="stats four">
      <div class="stat accent">
        <div class="stat-label">Active members</div>
        <div class="stat-value">{{ activeCount }}</div>
      </div>
      <div class="stat">
        <div class="stat-label">Paid</div>
        <div class="stat-value">{{ paidCount }}</div>
      </div>
      <div class="stat">
        <div class="stat-label">Unpaid</div>
        <div class="stat-value">{{ unpaidCount }}</div>
      </div>
      <div class="stat">
        <div class="stat-label">Collected</div>
        <div class="stat-value">{{ money(collected) }}</div>
      </div>
    </div>

    <p v-if="periods.length === 0" class="notice">
      Create a dues period to start recording payments. Until then, paid and unpaid are not shown.
    </p>

    <div class="toolbar">
      <input
        v-model="search"
        class="input grow"
        type="search"
        placeholder="Search members by name"
      />
      <select v-model="filter" class="input" aria-label="Filter by dues status">
        <option value="ALL">All members</option>
        <option value="PAID">Paid</option>
        <option value="UNPAID">Unpaid</option>
      </select>
    </div>

    <StateBox
      v-if="memberships.length === 0"
      kind="empty"
      title="No members yet"
      text="Join requests from members will show up here."
    />
    <StateBox
      v-else-if="filteredRows.length === 0"
      kind="empty"
      title="No members match"
      text="Try a different name or filter."
    />
    <template v-else>
      <div class="table-wrap">
        <table class="data">
          <thead>
            <tr>
              <th>Name</th>
              <th>Status</th>
              <th>Dues</th>
              <th>Paid so far</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="r in pagedRows" :key="r.membership.id">
              <td>
                <div class="strong">{{ r.membership.user.name }}</div>
                <div class="muted-text">{{ r.membership.user.email }}</div>
              </td>
              <td><StatusBadge :status="r.membership.status" /></td>
              <td>
                <StatusBadge v-if="r.balance" :status="r.balance.status" />
                <span v-else class="muted-text">-</span>
              </td>
              <td>
                <template v-if="r.balance">
                  {{ money(r.balance.paid) }} / {{ money(r.balance.amount) }}
                </template>
                <span v-else class="muted-text">-</span>
              </td>
              <td class="actions">
                <template v-if="r.membership.status === 'PENDING'">
                  <button class="btn sm" @click="approve(r.membership)">Approve</button>
                  <button class="btn sm outline" @click="remove(r.membership)">Remove</button>
                </template>
                <template v-else>
                  <button
                    v-if="r.balance"
                    class="btn sm outline"
                    :disabled="r.balance.status === 'PAID'"
                    @click="openPay(r)"
                  >
                    Record payment
                  </button>
                  <button class="btn sm ghost" @click="remove(r.membership)">Remove</button>
                </template>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <div class="pager">
        <button class="btn sm outline" :disabled="page <= 1" @click="page--">&lt; Prev</button>
        <span>Page {{ page }} of {{ totalPages }}</span>
        <button class="btn sm outline" :disabled="page >= totalPages" @click="page++">
          Next &gt;
        </button>
      </div>
    </template>
  </template>

  <div v-if="payRow" class="modal-backdrop" @click.self="payRow = null">
    <form class="modal" novalidate @submit.prevent="submitPay">
      <h3>Record payment</h3>
      <p class="sub">
        {{ payRow.membership.user.name }}
        <template v-if="payRow.balance">
          · remaining {{ money(payRow.balance.remaining) }}
        </template>
      </p>
      <label for="amount">Amount ($)</label>
      <input id="amount" v-model="payAmount" class="input" type="text" inputmode="decimal" />
      <label for="note">Note (optional)</label>
      <input id="note" v-model="payNote" class="input" type="text" placeholder="e.g. Cash" />
      <p v-if="payError" class="err">{{ payError }}</p>
      <div class="form-actions">
        <button type="button" class="btn outline" @click="payRow = null">Cancel</button>
        <button type="submit" class="btn" :disabled="paying">
          {{ paying ? 'Saving...' : 'Save payment' }}
        </button>
      </div>
    </form>
  </div>
</template>
