<script setup lang="ts">
// Shown when a signed-out visitor tries to save a place.
const { favoritePrompt, dismissFavoritePrompt } = useFavorites();
</script>

<template>
  <div v-if="favoritePrompt" class="modal-backdrop" role="presentation" @mousedown="dismissFavoritePrompt">
    <div
      aria-labelledby="favorite-prompt-title"
      aria-modal="true"
      class="favorite-prompt"
      role="dialog"
      @mousedown.stop
    >
      <button aria-label="Close" class="modal-close" type="button" @click="dismissFavoritePrompt">×</button>
      <span class="favorite-prompt-icon">
        <svg aria-hidden="true" viewBox="0 0 24 24">
          <path :d="heartPath" />
        </svg>
      </span>
      <p class="eyebrow">SAVE FOR LATER</p>
      <h2 id="favorite-prompt-title">Sign in to save {{ favoritePrompt }}</h2>
      <p>Your favorites will remain available as you explore this prototype.</p>
      <div class="form-actions">
        <AppButton to="/login" @click="dismissFavoritePrompt">Log in</AppButton>
        <AppButton to="/register" variant="secondary" @click="dismissFavoritePrompt">Create an account</AppButton>
      </div>
    </div>
  </div>
</template>
