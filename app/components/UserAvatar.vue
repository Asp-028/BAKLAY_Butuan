<script setup lang="ts">
const props = withDefaults(
  defineProps<{ name: string; image?: string; size?: "small" | "medium" | "large" }>(),
  { image: "", size: "medium" },
);

const initials = computed(() => initialsOf(props.name) || "BB");
</script>

<template>
  <span :class="['user-avatar', `user-avatar--${size}`]" :aria-label="`${name}'s profile picture`">
    <img v-if="image" alt="" :src="image" />
    <template v-else>{{ initials }}</template>
  </span>
</template>
