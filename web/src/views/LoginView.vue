<script setup lang="ts">
import { reactive, ref } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import { useAuthStore } from '../stores/auth'
import { errorMessage } from '../services/api'

const auth = useAuthStore()
const router = useRouter()
const route = useRoute()

const email = ref('')
const password = ref('')
const errors = reactive({ email: '', password: '' })
const serverError = ref('')
const submitting = ref(false)

function validate(): boolean {
  errors.email = ''
  errors.password = ''

  if (!email.value.trim()) {
    errors.email = 'Email is required'
  } else if (!/^\S+@\S+\.\S+$/.test(email.value)) {
    errors.email = 'Enter a valid email address'
  }

  if (!password.value) {
    errors.password = 'Password is required'
  }

  return !errors.email && !errors.password
}

async function onSubmit() {
  serverError.value = ''
  if (!validate()) return

  submitting.value = true
  try {
    await auth.login(email.value.trim(), password.value)
    const redirect = route.query.redirect
    const safe =
      typeof redirect === 'string' && redirect.startsWith('/') && !redirect.startsWith('//')
    await router.push(safe ? redirect : auth.isTreasurer ? '/dashboard' : '/clubs')
  } catch (e) {
    serverError.value = errorMessage(e)
  } finally {
    submitting.value = false
  }
}
</script>

<template>
  <div class="auth-wrap">
    <form class="auth-card" novalidate @submit.prevent="onSubmit">
      <div class="auth-logo"><span class="brand-mark">C</span> ClubDues</div>
      <h1>Welcome back</h1>
      <p class="auth-sub">Log in to manage your clubs and dues</p>

      <label for="email">Email</label>
      <input
        id="email"
        v-model="email"
        type="email"
        placeholder="name@email.com"
        :class="{ invalid: errors.email }"
      />
      <p v-if="errors.email" class="err">{{ errors.email }}</p>

      <label for="password">Password</label>
      <input
        id="password"
        v-model="password"
        type="password"
        placeholder="Your password"
        :class="{ invalid: errors.password }"
      />
      <p v-if="errors.password" class="err">{{ errors.password }}</p>

      <p v-if="serverError" class="err">{{ serverError }}</p>

      <button class="btn wide" type="submit" :disabled="submitting">
        {{ submitting ? 'Logging in...' : 'Log in' }}
      </button>

      <p class="auth-foot">No account yet? <RouterLink to="/register">Register</RouterLink></p>
    </form>
  </div>
</template>
