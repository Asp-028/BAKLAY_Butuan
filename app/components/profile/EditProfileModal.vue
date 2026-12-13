<script setup lang="ts">
const emit = defineEmits<{ close: [] }>();
const { profile, updateProfile } = useSession();

const draft = reactive({ ...profile.value });

function save() {
  const name = draft.name.trim();
  const username = draft.username.trim();
  if (!name || !username) return;
  updateProfile({
    name,
    username: username.startsWith("@") ? username : `@${username}`,
    bio: draft.bio.trim(),
  });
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
        <div class="form-actions">
          <AppButton type="submit">Save Changes</AppButton>
          <AppButton variant="secondary" @click="emit('close')">Cancel</AppButton>
        </div>
      </form>
    </div>
  </div>
</template>
