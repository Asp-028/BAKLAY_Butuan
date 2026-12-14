<script setup lang="ts">
const emit = defineEmits<{ close: [] }>();

const {
  user,
  profile,
  updateProfile,
  loading,
  error: authError,
} = useSession();

const draft = reactive({ ...profile.value });
const error = ref("");

const submitting = ref(false);
const busy = computed(() => loading.value || submitting.value);
watch(user, () => emit("close"));

function closeModal() {
  if (!busy.value) emit("close");
}

async function save() {
  if (busy.value) return;
  error.value = "";
  const name = draft.name.trim();
  const username = draft.username.trim().replace(/^@/, "");
  const bio = draft.bio.trim();
  if (!name || !username) {
    error.value = "Name and username are required.";
    return;
  }
  if (!/^[\p{L}\p{N}._-]{1,30}$/u.test(username)) {
    error.value = "Username must contain 1–30 letters, numbers, dots, underscores, or hyphens.";
    return;
  }
  if (bio.length > 160) {
    error.value = "Bio must be 160 characters or fewer.";
    return;
  }
  const accountId = user.value;
  submitting.value = true;
  try {
    const success = await updateProfile({ name, username: `@${username}`, bio });
    if (user.value !== accountId) return;
    if (!success) {
      error.value = authError.value ?? "Failed to update profile.";
      return;
    }
    emit("close");
  } catch {
    if (user.value === accountId) error.value = "Failed to update profile.";
  } finally {
    submitting.value = false;
  }
}
</script>

<template>
  <div class="modal-backdrop" role="presentation" @mousedown="closeModal">
    <div
      aria-labelledby="edit-profile-title"
      aria-modal="true"
      class="review-modal"
      role="dialog"
      @mousedown.stop
    >
      <button aria-label="Close" :disabled="busy" class="modal-close" type="button" @click="closeModal">×</button>
      <p class="eyebrow">PROFILE DETAILS</p>
      <h2 id="edit-profile-title">Edit Profile</h2>
      <form class="review-form edit-profile-form" @submit.prevent="save">
        <FormField label="Full name">
          <input :disabled="busy" v-model="draft.name" name="name" required />
        </FormField>
        <FormField label="Username">
          <input :disabled="busy" v-model="draft.username" name="username" required />
        </FormField>
        <FormField label="Short bio">
          <textarea :disabled="busy" v-model="draft.bio" maxlength="160" name="bio" rows="4" />
        </FormField>
        <p v-if="error" class="form-error">
          {{ error }}
        </p>

        <p class="form-notice">
          Username and bio are currently saved on this browser only.
        </p>
        <div class="form-actions">
          <AppButton type="submit" :disabled="busy">
            {{ busy ? "Saving..." : "Save Changes" }}
          </AppButton>
          <AppButton variant="secondary" :disabled="busy" @click="closeModal">Cancel</AppButton>
        </div>
      </form>
    </div>
  </div>
</template>
