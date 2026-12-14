<script setup lang="ts">
useHead({ title: "My Profile · Baklay Butuan" });

const route = useRoute();
const {
  user,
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

function uploadProfilePhoto(event: Event) {
  const file = (event.target as HTMLInputElement).files?.[0];
  uploadError.value = "";
  if (!file) return;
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

  reader.onload = () => {
    if (user.value !== accountId) return;

    setProfileImage(String(reader.result));
  };
  reader.onerror = () => {
    uploadError.value = "That image could not be read. Try another file.";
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
          <p class="eyebrow">MY PROFILE</p>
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
                reviews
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
          <AppButton variant="secondary" @click="editing = true">Edit Profile</AppButton>
          <button v-if="profileImage" class="profile-remove" type="button" @click="setProfileImage('')">
            Remove profile photo
          </button>
          <p v-if="uploadError" class="form-error">{{ uploadError }}</p>
        </div>
      </div>
    </section>
    <nav class="profile-tabs page-width" aria-label="Profile sections">
      <button
        v-for="tab in tabs"
        :key="tab.to"
        :class="{ 'is-active': route.path === tab.to }"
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
