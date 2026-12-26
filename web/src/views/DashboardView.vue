<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import { RouterLink, useRoute } from 'vue-router'
import { getClubMembers, getClubs } from '../services/clubService'
import { removeMembership, setMembershipStatus } from '../services/membershipService'
import { createPeriod, getPeriods } from '../services/duesService'
import { recordPayment } from '../services/paymentService'
import { errorMessage } from '../services/api'
import type { Club } from '../types/club'
import type { DuesPeriod } from '../types/duesPeriod'
import type { ClubMemberRow, MembersSummary } from '../types/page'
import { money } from '../utils/format'
import StateBox from '../components/StateBox.vue'
import StatusBadge from '../components/StatusBadge.vue'

const route = useRoute()

const loading = ref(true)
const error = ref('')
const actionError = ref('')
const membersLoading = ref(false)

const myClubs = ref<Club[]>([])
const clubId = ref<number | null>(null)
const periods = ref<DuesPeriod[]>([])
const periodId = ref<number | null>(null)

const rows = ref<ClubMemberRow[]>([])
const total = ref(0)
const totalPages = ref(1)
const summary = ref<MembersSummary>({ active: 0, paid: 0, unpaid: 0, collected: 0 })

const search = ref('')
const filter = ref<'ALL' | 'PAID' | 'UNPAID'>('ALL')
const page = ref(1)

const currentClub = computed(() => myClubs.value.find((c) => c.id === clubId.value) ?? null)
const hasFilters = computed(() => search.value.trim() !== '' || filter.value !== 'ALL')

// the server does the search, the paid/unpaid filter and the paging
async function loadMembers() {
  if (clubId.value === null) return
  membersLoading.value = true
  try {
    const res = await getClubMembers(clubId.value, {
      periodId: periodId.value ?? undefined,
      status: filter.value === 'ALL' ? undefined : filter.value,
      search: search.value.trim() || undefined,
      page: page.value,
    })
    // the last page became empty (for example after removing a member)
    if (res.data.length === 0 && page.value > 1) {
      page.value = res.totalPages
      return await loadMembers()
    }
    rows.value = res.data
    total.value = res.total
    totalPages.value = res.totalPages
    summary.value = res.summary
  } finally {
    membersLoading.value = false
  }
}

async function loadPeriods() {
  if (clubId.value === null) return
  periods.value = await getPeriods(clubId.value)
  if (!periods.value.some((p) => p.id === periodId.value)) {
    periodId.value = periods.value.at(-1)?.id ?? null
  }
  if (periodId.value === null) filter.value = 'ALL'
}

async function loadAll() {
  await loadPeriods()
  await loadMembers()
}

async function init() {
  loading.value = true
  error.value = ''
  try {
    const res = await getClubs({ mine: true, limit: 100 })
    myClubs.value = res.data
    const wanted = Number(route.query.club)
    clubId.value = myClubs.value.some((c) => c.id === wanted)
      ? wanted
      : (myClubs.value[0]?.id ?? null)
    await loadAll()
  } catch (e) {
    error.value = errorMessage(e)
  } finally {
    loading.value = false
  }
}

onMounted(init)

async function run(action: () => Promise<void>) {
  actionError.value = ''
  try {
    await action()
  } catch (e) {
    actionError.value = errorMessage(e)
  }
}

function onClubChange() {
  periodId.value = null
  filter.value = 'ALL'
  page.value = 1
  return run(loadAll)
}

function onPeriodChange() {
  page.value = 1
  return run(loadMembers)
}

function onFilterChange() {
  page.value = 1
  return run(loadMembers)
}

function goTo(p: number) {
  page.value = p
  return run(loadMembers)
}

// wait a moment after typing before asking the server
let timer: ReturnType<typeof setTimeout> | undefined
watch(search, () => {
  clearTimeout(timer)
  timer = setTimeout(() => {
    page.value = 1
    run(loadMembers)
  }, 300)
})
onUnmounted(() => clearTimeout(timer))

function approve(r: ClubMemberRow) {
  return run(async () => {
    await setMembershipStatus(r.membershipId, 'ACTIVE')
    await loadMembers()
  })
}

function remove(r: ClubMemberRow) {
  if (!window.confirm(`Remove ${r.user.name} from this club?`)) return
  return run(async () => {
    await removeMembership(r.membershipId)
    await loadMembers()
  })
}

// ---- record payment (modal) ----
const payRow = ref<ClubMemberRow | null>(null)
const payAmount = ref('')
const payNote = ref('')
const payError = ref('')
const paying = ref(false)

function openPay(r: ClubMemberRow) {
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
      membershipId: payRow.value.membershipId,
      duesPeriodId: periodId.value,
      amount,
      note: payNote.value.trim() || undefined,
    })
    payRow.value = null
    await loadMembers()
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
    page.value = 1
    await loadAll()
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
          <input id="pname" v-model="pName" class="input" type="text" placeholder="Semester 2 2026" />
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
        <div class="stat-value">{{ summary.active }}</div>
      </div>
      <div class="stat">
        <div class="stat-label">Paid</div>
        <div class="stat-value">{{ summary.paid }}</div>
      </div>
      <div class="stat">
        <div class="stat-label">Unpaid</div>
        <div class="stat-value">{{ summary.unpaid }}</div>
      </div>
      <div class="stat">
        <div class="stat-label">Collected</div>
        <div class="stat-value">{{ money(summary.collected) }}</div>
      </div>
    </div>

    <p v-if="periods.length === 0" class="notice">
      Create a dues period to start recording payments. Until then, paid and unpaid are not shown.
    </p>

    <div class="toolbar">
      <input v-model="search" class="input grow" type="search" placeholder="Search members by name" />
      <select
        v-model="filter"
        class="input"
        aria-label="Filter by dues status"
        :disabled="periodId === null"
        @change="onFilterChange"
      >
        <option value="ALL">All members</option>
        <option value="PAID">Paid</option>
        <option value="UNPAID">Unpaid</option>
      </select>
    </div>

    <StateBox
      v-if="rows.length === 0 && !membersLoading && !hasFilters"
      kind="empty"
      title="No members yet"
      text="Join requests from members will show up here."
    />
    <StateBox
      v-else-if="rows.length === 0 && !membersLoading"
      kind="empty"
      title="No members match"
      text="Try a different name or filter."
    />
    <template v-else>
      <div class="table-wrap" :class="{ busy: membersLoading }">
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
            <tr v-for="r in rows" :key="r.membershipId">
              <td>
                <div class="strong">{{ r.user.name }}</div>
                <div class="muted-text">{{ r.user.email }}</div>
              </td>
              <td><StatusBadge :status="r.membershipStatus" /></td>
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
                <template v-if="r.membershipStatus === 'PENDING'">
                  <button class="btn sm" @click="approve(r)">Approve</button>
                  <button class="btn sm outline" @click="remove(r)">Remove</button>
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
                  <button class="btn sm ghost" @click="remove(r)">Remove</button>
                </template>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <div class="pager">
        <button class="btn sm outline" :disabled="page <= 1" @click="goTo(page - 1)">
          &lt; Prev
        </button>
        <span>Page {{ page }} of {{ totalPages }} · {{ total }} members</span>
        <button class="btn sm outline" :disabled="page >= totalPages" @click="goTo(page + 1)">
          Next &gt;
        </button>
      </div>
    </template>
  </template>

  <div v-if="payRow" class="modal-backdrop" @click.self="payRow = null">
    <form class="modal" novalidate @submit.prevent="submitPay">
      <h3>Record payment</h3>
      <p class="sub">
        {{ payRow.user.name }}
        <template v-if="payRow.balance"> · remaining {{ money(payRow.balance.remaining) }} </template>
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