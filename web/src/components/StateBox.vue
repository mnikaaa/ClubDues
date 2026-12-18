<script setup lang="ts">
defineProps<{ kind: 'loading' | 'error' | 'empty'; title: string; text?: string }>()
defineEmits<{ retry: [] }>()
</script>

<template>
  <div class="state" :class="kind">
    <div v-if="kind === 'loading'" class="spinner" aria-hidden="true"></div>
    <div v-else class="state-icon" aria-hidden="true">{{ kind === 'error' ? '!' : '+' }}</div>
    <h3>{{ title }}</h3>
    <p v-if="text">{{ text }}</p>
    <button v-if="kind === 'error'" class="btn outline" @click="$emit('retry')">Retry</button>
    <slot />
  </div>
</template>
