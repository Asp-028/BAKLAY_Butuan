<script setup lang="ts">
const emit = defineEmits<{ close: [] }>();

const {
  profile,
  updateProfile,
  loading,
  error: authError,
} = useSession();

const draft = reactive({ ...profile.value });
const error = ref("");

async function save() {
  if (loading.value) return;

  error.value = "";

  const name = draft.name.trim();
  const username = draft.username.trim();

  if (!name || !username) {
    error.value = "Name and username are required.";
    return;
  }

  const success = await updateProfile({
    name,
    username: username.startsWith("@")
      ? username
      : `@${username}`,
    bio: draft.bio.trim(),
  });

  if (!success) {
    error.value =
      authError.value ??
      "Failed to update profile.";
    return;
  }

  emit("close");
}
</script>

<template>
  <div class="modal-backdrop" role="presentation" @mousedown="emit('close')">
    <div
      aria-labelledby="edit-profile-title"
      aria-modal="true"
      class="review-modal"
      role="dialog"
      @mousedown.stop
    >
      <button aria-label="Close" class="modal-close" type="button" @click="emit('close')">×</button>
      <p class="eyebrow">PROFILE DETAILS</p>
      <h2 id="edit-profile-title">Edit Profile</h2>
      <form class="review-form edit-profile-form" @submit.prevent="save">
        <FormField label="Full name">
          <input v-model="draft.name" name="name" required />
        </FormField>
        <FormField label="Username">
          <input v-model="draft.username" name="username" required />
        </FormField>
        <FormField label="Short bio">
          <textarea v-model="draft.bio" maxlength="160" name="bio" rows="4" />
        </FormField>
        <p v-if="error" class="form-error">
          {{ error }}
        </p>

        <p class="form-notice">
          Username and bio are currently saved on this browser only.
        </p>
        <div class="form-actions">
          <AppButton type="submit" :disabled="loading">
            {{ loading ? "Saving..." : "Save Changes" }}
          </AppButton>
          <AppButton variant="secondary" @click="emit('close')">Cancel</AppButton>
        </div>
      </form>
    </div>
  </div>
</template>
