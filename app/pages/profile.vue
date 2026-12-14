<script setup lang="ts">
useHead({ title: "My Profile · Baklay Butuan" });

const route = useRoute();
const { role, managedPlace, profile, profileImage, setProfileImage } = useSession();
const { myReviews, favorites } = useMyActivity();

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
  const reader = new FileReader();
  reader.onload = () => setProfileImage(String(reader.result));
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
          <UserAvatar :image="profileImage" :name="profile.name" size="large" />
          <label class="profile-upload">Change photo<input accept="image/*" type="file" @change="uploadProfilePhoto" /></label>
        </div>
        <div>
          <p class="eyebrow">{{ role === "establishment" ? `MANAGES ${managedPlace.toUpperCase()}` : "MY PROFILE" }}</p>
          <h1>{{ profile.name }}</h1>
          <p class="profile-username">{{ profile.username }}</p>
          <p class="profile-bio">{{ profile.bio }}</p>
          <div class="profile-stats">
            <span><strong>{{ myReviews.length }}</strong> reviews</span>
            <span><strong>{{ favorites.length }}</strong> bookmarked</span>
          </div>
          <AppButton variant="secondary" @click="editing = true">Edit Profile</AppButton>
          <button v-if="profileImage" class="profile-remove" type="button" @click="setProfileImage('')">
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
        :aria-current="route.path === tab.to ? 'page' : undefined"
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
