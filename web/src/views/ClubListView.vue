<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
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
const memberships = ref<Membership[]>([])

onMounted(async () => {
  store.fetchClubs()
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

const filtered = computed(() => {
  const q = search.value.trim().toLowerCase()
  return store.clubs.filter((c) => c.name.toLowerCase().includes(q))
})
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
    @retry="store.fetchClubs()"
  />
  <StateBox
    v-else-if="store.clubs.length === 0"
    kind="empty"
    title="No clubs yet"
    text="Clubs created by treasurers will show up here."
  />
  <StateBox
    v-else-if="filtered.length === 0"
    kind="empty"
    title="No clubs match your search"
    text="Try a different name."
  />
  <div v-else class="grid">
    <ClubCard
      v-for="club in filtered"
      :key="club.id"
      :club="club"
      :status="statusByClub.get(club.id) ?? null"
      :mine="club.treasurerId === auth.user?.id"
    />
  </div>
</template>
