<script setup lang="ts">
useHead({ title: "My Profile · Baklay Butuan" });

const route = useRoute();
const authStore = useAuthStore();
const profileLoading = ref(false);
const profileError = ref("");
let profileRequestId = 0;

async function refreshProfile() {
  if (authStore.loading || !authStore.isAuthenticated) return;
  const accountId = authStore.currentUser?.id;
  const requestId = ++profileRequestId;
  profileLoading.value = true;
  profileError.value = "";
  try {
    const result = await authStore.fetchProfile();
    if (requestId !== profileRequestId || authStore.currentUser?.id !== accountId) return;
    if (!result) profileError.value = authStore.error ?? "Failed to refresh profile.";
  } finally {
    if (requestId === profileRequestId) profileLoading.value = false;
  }
}
onMounted(refreshProfile);
const {
  user,
  isEstablishment,
  profile,
  profileImage,
  setProfileImage,
} = useSession();
const {
  myReviews,
  reviewsLoading,
  reviewsError,
  refreshReviews,
  favorites,
  favoritesLoading,
  favoritesError,
} = useMyActivity();

onMounted(refreshReviews);

watch(user, (accountId) => {
  if (accountId) {
    void refreshReviews();
  }
});

const editing = ref(false);
const uploadError = ref("");

const tabs = [
  { to: "/profile", label: "Overview" },
  { to: "/profile/reviews", label: "My Reviews" },
  { to: "/profile/saved", label: "Saved Places" },
];

const MAX_PHOTO_BYTES = 2_500_000;
let photoRequestId = 0;
watch(user, () => {
  photoRequestId++;
  profileRequestId++;
  profileLoading.value = false;
  uploadError.value = "";
  profileError.value = "";
  editing.value = false;
}, { flush: "sync" });
onBeforeUnmount(() => {
  photoRequestId++;
  profileRequestId++;
});
function removeProfilePhoto() {
  photoRequestId++;
  uploadError.value = "";
  if (!setProfileImage("")) uploadError.value = "Unable to remove the saved profile photo.";
}
function uploadProfilePhoto(event: Event) {
  const input = event.target as HTMLInputElement;
  const file = input.files?.[0];
  input.value = "";
  if (!file) return;
  const requestId = ++photoRequestId;
  uploadError.value = "";
  if (!file.type.startsWith("image/")) {
    uploadError.value = "Choose a valid image file.";
    return;
  }
  if (file.size > MAX_PHOTO_BYTES) {
    uploadError.value = "Choose an image smaller than 2.5 MB.";
    return;
  }
  const accountId = user.value;
  if (!accountId) return;
  const reader = new FileReader();
  const isCurrentRequest = () => requestId === photoRequestId && user.value === accountId;
  reader.onload = () => {
    if (!isCurrentRequest()) return;
    if (typeof reader.result !== "string") {
      uploadError.value = "Unable to read the selected image.";
      return;
    }
    if (!setProfileImage(reader.result)) {
      uploadError.value = "Unable to save this photo in browser storage. Try a smaller image.";
    }
  };
  reader.onerror = () => {
    if (isCurrentRequest()) uploadError.value = "That image could not be read. Try another file.";
  };
  reader.readAsDataURL(file);
}
</script>

<template>
  <main class="directory-page profile-page">
    <section class="profile-hero">
      <div class="page-width profile-header">
        <div class="profile-photo-control">
            <UserAvatar
              :image="profileImage"
              :name="profile.name"
              size="large"
            />

            <label class="profile-upload">
              Change photo
              <input
                accept="image/*"
                type="file"
                @change="uploadProfilePhoto"
              />
            </label>

            <small>Profile photo is saved on this browser only.</small>
          </div>
        <div>
          <p class="eyebrow">{{ isEstablishment ? "ESTABLISHMENT PROFILE" : "MY PROFILE" }}</p>
          <h1>{{ profile.name }}</h1>
          <p class="profile-username">{{ profile.username }}</p>
          <p class="profile-bio">{{ profile.bio }}</p>
          <div class="profile-stats">
            <span>
                <strong>
                  {{
                    reviewsLoading || reviewsError
                      ? "—"
                      : myReviews.length
                  }}
                </strong>
                {{ myReviews.length === 1 && !reviewsLoading && !reviewsError ? "review" : "reviews" }}
              </span>
            <span>
              <strong>
                {{
                  favoritesLoading || favoritesError
                    ? "—"
                    : favorites.length
                }}
              </strong>
              bookmarked
            </span>
          </div>
          <p v-if="profileLoading" role="status">Refreshing profile...</p>
          <div v-else-if="profileError" role="alert">
            <p class="form-error">{{ profileError }}</p>
            <AppButton variant="secondary" @click="refreshProfile">Retry Profile</AppButton>
          </div>
          <AppButton variant="secondary" :disabled="profileLoading || authStore.loading" @click="editing = true">Edit Profile</AppButton>
          <button v-if="profileImage" class="profile-remove" type="button" @click="removeProfilePhoto">
            Remove profile photo
          </button>
          <p v-if="uploadError" class="form-error" role="alert">{{ uploadError }}</p>
        </div>
      </div>
    </section>
    <nav class="profile-tabs page-width" aria-label="Profile sections">
      <button
        v-for="tab in tabs"
        :key="tab.to"
        :class="{ 'is-active': route.path === tab.to }"
        :aria-current="route.path === tab.to ? 'page' : undefined"
        type="button"
        @click="navigateTo(tab.to)"
      >
        {{ tab.label }}
      </button>
    </nav>
    <section class="profile-content page-width">
      <NuxtPage />
    </section>
    <ProfileEditProfileModal v-if="editing" @close="editing = false" />
  </main>
</template>
