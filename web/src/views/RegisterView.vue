<script setup lang="ts">
import { reactive, ref } from 'vue'
import { RouterLink, useRouter } from 'vue-router'
import { useAuthStore } from '../stores/auth'
import { errorMessage } from '../services/api'

const auth = useAuthStore()
const router = useRouter()

const name = ref('')
const email = ref('')
const password = ref('')
const errors = reactive({ name: '', email: '', password: '' })
const serverError = ref('')
const submitting = ref(false)

function validate(): boolean {
  errors.name = name.value.trim() ? '' : 'Name is required'

  if (!email.value.trim()) {
    errors.email = 'Email is required'
  } else if (!/^\S+@\S+\.\S+$/.test(email.value)) {
    errors.email = 'Enter a valid email address'
  } else {
    errors.email = ''
  }

  if (!password.value) {
    errors.password = 'Password is required'
  } else if (password.value.length < 8) {
    errors.password = 'Password must be at least 8 characters'
  } else {
    errors.password = ''
  }

  return !errors.name && !errors.email && !errors.password
}

async function onSubmit() {
  serverError.value = ''
  if (!validate()) return

  submitting.value = true
  try {
    await auth.register(name.value.trim(), email.value.trim(), password.value)
    await router.push('/clubs')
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
      <h1>Create your account</h1>
      <p class="auth-sub">Join clubs and keep track of your dues</p>

      <label for="name">Full name</label>
      <input
        id="name"
        v-model="name"
        type="text"
        placeholder="Sokha Chan"
        :class="{ invalid: errors.name }"
      />
      <p v-if="errors.name" class="err">{{ errors.name }}</p>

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
        placeholder="At least 8 characters"
        :class="{ invalid: errors.password }"
      />
      <p v-if="errors.password" class="err">{{ errors.password }}</p>

      <p v-if="serverError" class="err">{{ serverError }}</p>

      <button class="btn wide" type="submit" :disabled="submitting">
        {{ submitting ? 'Creating account...' : 'Register' }}
      </button>

      <p class="auth-foot">Already have an account? <RouterLink to="/login">Log in</RouterLink></p>
    </form>
  </div>
</template>
