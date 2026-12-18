<script setup lang="ts">
import { computed } from 'vue'

const props = defineProps<{ status: string; label?: string }>()

const tone = computed(() => {
  if (['ACTIVE', 'PAID', 'YOURS'].includes(props.status)) return 'ok'
  if (props.status === 'PENDING') return 'warn'
  if (props.status === 'UNPAID') return 'bad'
  return 'muted'
})

const text = computed(
  () => props.label ?? props.status.charAt(0) + props.status.slice(1).toLowerCase(),
)
</script>

<template>
  <span class="badge" :class="tone">{{ text }}</span>
</template>
