<script setup lang="ts">
const { user, profileImage, displayName, logout } = useSession();
const { theme } = useTheme();

const accountOpen = ref(false);

const logoSrc = computed(() =>
  theme.value === "dark"
    ? "/images/branding/baklay-butuan-logo-dark.webp"
    : "/images/branding/baklay-butuan-logo.webp",
);

function closeAccountMenu() {
  accountOpen.value = false;
}

function signOut() {
  logout();
  closeAccountMenu();
  navigateTo("/login");
}
</script>

<template>
  <header class="navbar">
    <NuxtLink class="brand" to="/" aria-label="Baklay Butuan home">
      <img alt="Baklay Butuan — Wander, Discover, Connect" class="brand-logo" :src="logoSrc" />
    </NuxtLink>
    <nav class="nav-links" aria-label="Main navigation">
      <NuxtLink to="/" exact-active-class="active">Home</NuxtLink>
      <NuxtLink to="/explore" active-class="active">Directory</NuxtLink>
      <NuxtLink to="/community" active-class="active">Community</NuxtLink>
    </nav>
    <div class="nav-actions">
      <div v-if="user" class="account-control">
        <NuxtLink aria-label="Open My Profile" class="profile-avatar-link" to="/profile" @click="closeAccountMenu">
          <UserAvatar :image="profileImage" :name="displayName" size="small" />
        </NuxtLink>
        <button class="account-button" type="button" @click="accountOpen = !accountOpen">{{ displayName }}</button>
        <div v-if="accountOpen" class="account-menu">
          <NuxtLink to="/profile" @click="closeAccountMenu">Profile</NuxtLink>
          <NuxtLink to="/profile/saved" @click="closeAccountMenu">Saved Places</NuxtLink>
          <NuxtLink to="/profile/reviews" @click="closeAccountMenu">My Reviews</NuxtLink>
          <ThemeToggle variant="menu" />
          <button type="button" @click="signOut">Log out</button>
        </div>
      </div>
      <template v-else>
        <NuxtLink class="nav-text-button" to="/login">Log in</NuxtLink>
        <NuxtLink class="signup-button" to="/register">Sign up</NuxtLink>
      </template>
    </div>
  </header>
</template>
