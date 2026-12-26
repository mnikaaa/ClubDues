<script setup lang="ts">
import { onMounted, reactive, ref } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import { createClub, getClub, updateClub } from '../services/clubService'
import { errorMessage } from '../services/api'
import StateBox from '../components/StateBox.vue'

const route = useRoute()
const router = useRouter()

// the same form creates a club (/clubs/new) and edits one (/clubs/:id/edit)
const editId = route.params.id ? Number(route.params.id) : null
const isEdit = editId !== null

const name = ref('')
const description = ref('')
const duesAmount = ref('')
const errors = reactive({ name: '', description: '', duesAmount: '' })
const serverError = ref('')
const submitting = ref(false)
const loadingClub = ref(isEdit)
const loadError = ref('')

onMounted(async () => {
  if (editId === null) return
  try {
    const club = await getClub(editId)
    name.value = club.name
    description.value = club.description
    duesAmount.value = String(club.duesAmount)
  } catch (e) {
    loadError.value = errorMessage(e)
  } finally {
    loadingClub.value = false
  }
})

function validate(): boolean {
  errors.name = name.value.trim() ? '' : 'Club name is required'
  errors.description = description.value.trim() ? '' : 'Description is required'

  const amount = Number(duesAmount.value)
  if (!duesAmount.value) {
    errors.duesAmount = 'Dues amount is required'
  } else if (Number.isNaN(amount) || amount <= 0) {
    errors.duesAmount = 'Dues must be a positive number'
  } else {
    errors.duesAmount = ''
  }

  return !errors.name && !errors.description && !errors.duesAmount
}

async function onSubmit() {
  serverError.value = ''
  if (!validate()) return

  const body = {
    name: name.value.trim(),
    description: description.value.trim(),
    duesAmount: Number(duesAmount.value),
  }

  submitting.value = true
  try {
    const club = editId === null ? await createClub(body) : await updateClub(editId, body)
    await router.push(`/clubs/${club.id}`)
  } catch (e) {
    serverError.value = errorMessage(e)
  } finally {
    submitting.value = false
  }
}
</script>

<template>
  <RouterLink :to="isEdit ? `/clubs/${editId}` : '/dashboard'" class="back">
    &larr; {{ isEdit ? 'Back to club' : 'Back to dashboard' }}
  </RouterLink>

  <StateBox v-if="loadingClub" kind="loading" title="Loading club..." />
  <StateBox v-else-if="loadError" kind="error" title="Couldn't load this club" :text="loadError" />

  <div v-else class="auth-wrap">
    <form class="auth-card wide-card" novalidate @submit.prevent="onSubmit">
      <h1 class="left">{{ isEdit ? 'Edit club' : 'Create a club' }}</h1>
      <p class="sub">Members will see this on the club list.</p>

      <label for="name">Club name</label>
      <input
        id="name"
        v-model="name"
        type="text"
        placeholder="Coding Club"
        :class="{ invalid: errors.name }"
      />
      <p v-if="errors.name" class="err">{{ errors.name }}</p>

      <label for="description">Description</label>
      <textarea
        id="description"
        v-model="description"
        rows="4"
        placeholder="What does your club do?"
        :class="{ invalid: errors.description }"
      ></textarea>
      <p v-if="errors.description" class="err">{{ errors.description }}</p>

      <label for="dues">Default dues per period ($)</label>
      <input
        id="dues"
        v-model="duesAmount"
        type="text"
        inputmode="decimal"
        placeholder="5"
        :class="{ invalid: errors.duesAmount }"
      />
      <p v-if="errors.duesAmount" class="err">{{ errors.duesAmount }}</p>

      <p v-if="serverError" class="err">{{ serverError }}</p>

      <div class="form-actions">
        <RouterLink :to="isEdit ? `/clubs/${editId}` : '/dashboard'" class="btn outline">
          Cancel
        </RouterLink>
        <button class="btn" type="submit" :disabled="submitting">
          {{ submitting ? 'Saving...' : isEdit ? 'Save changes' : 'Create club' }}
        </button>
      </div>
    </form>
  </div>
</template>