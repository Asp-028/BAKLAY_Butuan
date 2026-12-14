<script setup lang="ts">
const {
  favoritePrompt,
  dismissFavoritePrompt,
  error,
  loading,
  refreshFavorites,
} = useFavorites();

const authStore = useAuthStore();
</script>

<template>
  <div
    v-if="authStore.isClient && error"
    class="saved-places-notice"
    role="alert"
  >
    <p>{{ error }}</p>

    <AppButton
      variant="secondary"
      :disabled="loading"
      @click="refreshFavorites"
    >
      Refresh bookmarks
    </AppButton>
  </div>
  <AppDialog
    v-if="favoritePrompt"
    dialog-class="favorite-prompt"
    labelledby="favorite-prompt-title"
    @close="dismissFavoritePrompt"
  >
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
  </AppDialog>
</template>
