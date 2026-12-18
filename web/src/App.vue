<script setup lang="ts">
import { RouterLink, RouterView, useRouter } from 'vue-router'
import { useAuthStore } from './stores/auth'
import { initials } from './utils/format'

const auth = useAuthStore()
const router = useRouter()

function logout() {
  auth.logout()
  router.push('/login')
}
</script>

<template>
  <header class="navbar">
    <RouterLink to="/clubs" class="brand"><span class="brand-mark">C</span> ClubDues</RouterLink>
    <nav class="nav-links">
      <template v-if="auth.isLoggedIn">
        <RouterLink v-if="auth.isTreasurer" to="/dashboard">Dashboard</RouterLink>
        <RouterLink to="/clubs">Clubs</RouterLink>
        <RouterLink v-if="!auth.isTreasurer" to="/my-payments">My payments</RouterLink>
        <span class="role-pill">{{ auth.isTreasurer ? 'Treasurer' : 'Member' }}</span>
        <span class="avatar" :title="auth.user?.name">{{ initials(auth.user?.name ?? '') }}</span>
        <button class="link-btn" @click="logout">Logout</button>
      </template>
      <template v-else>
        <RouterLink to="/login">Log in</RouterLink>
        <RouterLink to="/register" class="btn sm">Register</RouterLink>
      </template>
    </nav>
  </header>

  <main class="page">
    <RouterView />
  </main>
</template>
