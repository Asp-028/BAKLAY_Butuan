<script setup lang="ts">
// Dark mode switch. The variant matches where it sits: the account menu,
// the mobile menu, or the corner of the sign-in pages.
withDefaults(defineProps<{ variant?: "menu" | "mobile" | "auth" }>(), { variant: "menu" });
const { theme, toggleTheme } = useTheme();
const isDark = computed(() => theme.value === "dark");
</script>

<template>
  <button
    aria-label="Dark mode"
    :aria-pressed="isDark"
    :class="variant === 'auth' ? 'auth-theme-toggle' : 'theme-toggle'"
    type="button"
    @click="toggleTheme"
  >
    <span v-if="variant === 'menu'" class="theme-toggle-label">
      <AppIcon :name="isDark ? 'sun' : 'moon'" :size="17" />Dark mode
    </span>
    <template v-else>
      <AppIcon :name="isDark ? 'sun' : 'moon'" :size="variant === 'mobile' ? 18 : 17" />
      <span>Dark mode</span>
    </template>
    <span aria-hidden="true" class="theme-switch">
      <span />
    </span>
  </button>
</template>
