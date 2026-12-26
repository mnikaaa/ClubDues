<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import { useClubsStore } from '../stores/clubs'
import { useAuthStore } from '../stores/auth'
import { getMemberships, joinClub } from '../services/membershipService'
import { getPeriods } from '../services/duesService'
import { deleteClub } from '../services/clubService'
import { errorMessage } from '../services/api'
import type { Membership } from '../types/membership'
import type { DuesPeriod } from '../types/duesPeriod'
import { formatDate, money } from '../utils/format'
import StateBox from '../components/StateBox.vue'
import StatusBadge from '../components/StatusBadge.vue'

const route = useRoute()
const router = useRouter()
const store = useClubsStore()
const auth = useAuthStore()

const id = Number(route.params.id)
const myMembership = ref<Membership | null>(null)
const periods = ref<DuesPeriod[]>([])
const joining = ref(false)
const joinError = ref('')

const isOwner = computed(() => store.club?.treasurerId === auth.user?.id)

async function loadExtras() {
  try {
    periods.value = await getPeriods(id)
  } catch {
    periods.value = []
  }
  if (!auth.isTreasurer) {
    try {
      const list = await getMemberships()
      myMembership.value = list.find((m) => m.clubId === id) ?? null
    } catch {
      myMembership.value = null
    }
  }
}

onMounted(() => {
  store.fetchClub(id)
  loadExtras()
})

const deleting = ref(false)
const deleteError = ref('')

async function removeClub() {
  if (
    !window.confirm('Delete this club, its members and its dues periods? This cannot be undone.')
  ) {
    return
  }
  deleteError.value = ''
  deleting.value = true
  try {
    await deleteClub(id)
    await router.push('/dashboard')
  } catch (e) {
    deleteError.value = errorMessage(e)
  } finally {
    deleting.value = false
  }
}

async function join() {
  joinError.value = ''
  joining.value = true
  try {
    myMembership.value = await joinClub(id)
  } catch (e) {
    joinError.value = errorMessage(e)
  } finally {
    joining.value = false
  }
}
</script>

<template>
  <RouterLink to="/clubs" class="back">&larr; Back to clubs</RouterLink>

  <StateBox v-if="store.clubLoading" kind="loading" title="Loading club..." />
  <StateBox
    v-else-if="store.clubError"
    kind="error"
    title="Couldn't load this club"
    :text="store.clubError"
    @retry="store.fetchClub(id)"
  />

  <div v-else-if="store.club" class="detail">
    <section>
      <div class="banner big">{{ store.club.name.charAt(0) }}</div>
      <h1 class="detail-title">{{ store.club.name }}</h1>
      <h3>About this club</h3>
      <p class="desc">{{ store.club.description }}</p>

      <h3>Dues periods</h3>
      <p v-if="periods.length === 0" class="desc">
        The treasurer has not created a dues period yet.
      </p>
      <div v-else class="table-wrap">
        <table class="data">
          <thead>
            <tr>
              <th>Period</th>
              <th>Amount</th>
              <th>From</th>
              <th>To</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="p in periods" :key="p.id">
              <td>{{ p.name }}</td>
              <td>{{ money(p.amount) }}</td>
              <td>{{ formatDate(p.startDate) }}</td>
              <td>{{ formatDate(p.endDate) }}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>

    <aside class="side-card">
      <div class="label">Default dues</div>
      <div class="price">{{ money(store.club.duesAmount) }}</div>
      <div class="info-row">
        <span>Treasurer</span><span>{{ store.club.treasurer.name }}</span>
      </div>
      <div class="info-row">
        <span>Members</span><span>{{ store.club._count.memberships }}</span>
      </div>

      <template v-if="auth.isTreasurer">
                <template v-if="isOwner">
          <RouterLink :to="`/dashboard?club=${store.club.id}`" class="btn wide">
            Manage this club
          </RouterLink>
          <RouterLink :to="`/clubs/${store.club.id}/edit`" class="btn outline wide">
            Edit club
          </RouterLink>
          <button class="btn danger wide" :disabled="deleting" @click="removeClub">
            {{ deleting ? 'Deleting...' : 'Delete club' }}
          </button>
          <p v-if="deleteError" class="err">{{ deleteError }}</p>
        </template>
        <p v-else class="note">Only this club's treasurer can manage it.</p>
      </template>
      <template v-else>
        <div v-if="myMembership" class="join-status">
          <StatusBadge :status="myMembership.status" />
          <p class="note">
            {{
              myMembership.status === 'PENDING'
                ? 'Waiting for the treasurer to approve your request.'
                : 'You are a member of this club.'
            }}
          </p>
        </div>
        <button v-else class="btn wide" :disabled="joining" @click="join">
          {{ joining ? 'Sending request...' : 'Request to join' }}
        </button>
        <p v-if="joinError" class="err">{{ joinError }}</p>
      </template>
    </aside>
  </div>
</template>
