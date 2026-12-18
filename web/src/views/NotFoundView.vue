<script setup lang="ts">
import { RouterLink } from 'vue-router'
import StateBox from '../components/StateBox.vue'
</script>

<template>
  <StateBox kind="empty" title="Page not found" text="This page does not exist.">
    <RouterLink to="/clubs" class="btn">Back to clubs</RouterLink>
  </StateBox>
</template>
