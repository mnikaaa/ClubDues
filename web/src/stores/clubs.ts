import { ref } from 'vue'
import { defineStore } from 'pinia'
import type { Club } from '../types/club'
import { getClub, getClubs } from '../services/clubService'
import type { ClubQuery } from '../services/clubService'
import { errorMessage } from '../services/api'

export const useClubsStore = defineStore('clubs', () => {
  // one page of the club list
  const clubs = ref<Club[]>([])
  const total = ref(0)
  const page = ref(1)
  const totalPages = ref(1)
  const loading = ref(false)
  const error = ref<string | null>(null)

  // one selected club (detail page)
  const club = ref<Club | null>(null)
  const clubLoading = ref(false)
  const clubError = ref<string | null>(null)

  async function fetchClubs(query: ClubQuery = {}) {
    loading.value = true
    error.value = null
    try {
      const res = await getClubs(query)
      clubs.value = res.data
      total.value = res.total
      page.value = res.page
      totalPages.value = res.totalPages
    } catch (e) {
      error.value = errorMessage(e)
    } finally {
      loading.value = false
    }
  }

  async function fetchClub(id: number) {
    clubLoading.value = true
    clubError.value = null
    club.value = null
    try {
      club.value = await getClub(id)
    } catch (e) {
      clubError.value = errorMessage(e)
    } finally {
      clubLoading.value = false
    }
  }

  return {
    clubs,
    total,
    page,
    totalPages,
    loading,
    error,
    fetchClubs,
    club,
    clubLoading,
    clubError,
    fetchClub,
  }
})