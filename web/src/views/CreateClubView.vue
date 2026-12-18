<script setup lang="ts">
import { reactive, ref } from 'vue'
import { RouterLink, useRouter } from 'vue-router'
import { createClub } from '../services/clubService'
import { errorMessage } from '../services/api'

const router = useRouter()

const name = ref('')
const description = ref('')
const duesAmount = ref('')
const errors = reactive({ name: '', description: '', duesAmount: '' })
const serverError = ref('')
const submitting = ref(false)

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

  submitting.value = true
  try {
    const club = await createClub({
      name: name.value.trim(),
      description: description.value.trim(),
      duesAmount: Number(duesAmount.value),
    })
    await router.push(`/clubs/${club.id}`)
  } catch (e) {
    serverError.value = errorMessage(e)
  } finally {
    submitting.value = false
  }
}
</script>

<template>
  <RouterLink to="/dashboard" class="back">&larr; Back to dashboard</RouterLink>

  <div class="auth-wrap">
    <form class="auth-card wide-card" novalidate @submit.prevent="onSubmit">
      <h1 class="left">Create a club</h1>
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
        <RouterLink to="/dashboard" class="btn outline">Cancel</RouterLink>
        <button class="btn" type="submit" :disabled="submitting">
          {{ submitting ? 'Creating...' : 'Create club' }}
        </button>
      </div>
    </form>
  </div>
</template>
