<script setup lang="ts">
import { RouterLink } from 'vue-router'
import type { Club } from '../types/club'
import type { MembershipStatus } from '../types/membership'
import StatusBadge from './StatusBadge.vue'
import { money } from '../utils/format'

defineProps<{ club: Club; status: MembershipStatus | null; mine: boolean }>()
</script>

<template>
  <RouterLink :to="`/clubs/${club.id}`" class="club-card">
    <div class="banner">{{ club.name.charAt(0) }}</div>
    <div class="club-body">
      <h3>{{ club.name }}</h3>
      <p class="meta">
        {{ money(club.duesAmount) }} per period · {{ club._count.memberships }} members
      </p>
      <p class="meta">Treasurer: {{ club.treasurer.name }}</p>
      <StatusBadge v-if="mine" status="YOURS" label="Your club" />
      <StatusBadge v-else-if="status" :status="status" />
    </div>
  </RouterLink>
</template>
