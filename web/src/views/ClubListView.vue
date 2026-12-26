<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import { RouterLink } from 'vue-router'
import { useClubsStore } from '../stores/clubs'
import { useAuthStore } from '../stores/auth'
import { getMemberships } from '../services/membershipService'
import type { Membership, MembershipStatus } from '../types/membership'
import ClubCard from '../components/ClubCard.vue'
import StateBox from '../components/StateBox.vue'

const store = useClubsStore()
const auth = useAuthStore()
const search = ref('')
const page = ref(1)
const memberships = ref<Membership[]>([])

function load() {
  store.fetchClubs({ search: search.value.trim() || undefined, page: page.value, limit: 2 })
}

// wait a moment after typing before asking the server
let timer: ReturnType<typeof setTimeout> | undefined
watch(search, () => {
  clearTimeout(timer)
  timer = setTimeout(() => {
    page.value = 1
    load()
  }, 300)
})
onUnmounted(() => clearTimeout(timer))

function go(p: number) {
  page.value = p
  load()
}

onMounted(async () => {
  load()
  if (!auth.isTreasurer) {
    try {
      memberships.value = await getMemberships()
    } catch {
      memberships.value = []
    }
  }
})

const statusByClub = computed(
  () => new Map(memberships.value.map((m): [number, MembershipStatus] => [m.clubId, m.status])),
)
</script>

<template>
  <div class="page-head">
    <div>
      <h1>Browse clubs</h1>
      <p class="sub">Find a club and request to join.</p>
    </div>
    <RouterLink v-if="auth.isTreasurer" to="/clubs/new" class="btn">Create club</RouterLink>
  </div>

  <div class="toolbar">
    <input v-model="search" class="input grow" type="search" placeholder="Search clubs by name" />
  </div>

  <StateBox v-if="store.loading" kind="loading" title="Loading clubs..." />
  <StateBox
    v-else-if="store.error"
    kind="error"
    title="Couldn't load clubs"
    :text="store.error"
    @retry="load"
  />
  <StateBox
    v-else-if="store.clubs.length === 0 && search.trim()"
    kind="empty"
    title="No clubs match your search"
    text="Try a different name."
  />
  <StateBox
    v-else-if="store.clubs.length === 0"
    kind="empty"
    title="No clubs yet"
    text="Clubs created by treasurers will show up here."
  />
  <template v-else>
    <div class="grid">
      <ClubCard
        v-for="club in store.clubs"
        :key="club.id"
        :club="club"
        :status="statusByClub.get(club.id) ?? null"
        :mine="club.treasurerId === auth.user?.id"
      />
    </div>
    <div v-if="store.totalPages > 1" class="pager">
      <button class="btn sm outline" :disabled="store.page <= 1" @click="go(store.page - 1)">
        &lt; Prev
      </button>
      <span>Page {{ store.page }} of {{ store.totalPages }} · {{ store.total }} clubs</span>
      <button
        class="btn sm outline"
        :disabled="store.page >= store.totalPages"
        @click="go(store.page + 1)"
      >
        Next &gt;
      </button>
    </div>
  </template>
</template>