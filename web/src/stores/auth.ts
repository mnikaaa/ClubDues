import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import { api, tokenStorage, USER_KEY } from '../services/api'
import type { User } from '../types/user'

interface AuthResponse {
  accessToken: string
  user: User
}

function loadUser(): User | null {
  try {
    const raw = localStorage.getItem(USER_KEY)
    return raw ? (JSON.parse(raw) as User) : null
  } catch {
    return null
  }
}

export const useAuthStore = defineStore('auth', () => {
  const user = ref<User | null>(tokenStorage.get() ? loadUser() : null)
  const isLoggedIn = computed(() => user.value !== null)
  const isTreasurer = computed(() => user.value?.role === 'TREASURER')

  function save(res: AuthResponse) {
    tokenStorage.set(res.accessToken)
    localStorage.setItem(USER_KEY, JSON.stringify(res.user))
    user.value = res.user
  }

  async function login(email: string, password: string) {
    save(await api<AuthResponse>('/auth/login', { method: 'POST', body: { email, password } }))
  }

  async function register(name: string, email: string, password: string) {
    save(
      await api<AuthResponse>('/auth/register', {
        method: 'POST',
        body: { name, email, password },
      }),
    )
  }

  function logout() {
    tokenStorage.clear()
    user.value = null
  }

  return { user, isLoggedIn, isTreasurer, login, register, logout }
})
