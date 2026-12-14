<script setup lang="ts">
// Round profile picture, or initials when there is no photo. Set `decorative`
// when a surrounding control already names it (e.g. "Open My Profile").
const props = withDefaults(
  defineProps<{
    name: string;
    image?: string;
    size?: "small" | "medium" | "large";
    decorative?: boolean;
  }>(),
  { image: "", size: "medium", decorative: false },
);

const initials = computed(() => initialsOf(props.name) || "BB");
</script>

<template>
  <span
    :class="['user-avatar', `user-avatar--${size}`]"
    :role="decorative ? undefined : 'img'"
    :aria-label="decorative ? undefined : `${name}'s profile picture`"
    :aria-hidden="decorative ? 'true' : undefined"
  >
    <img v-if="image" alt="" :src="image" />
    <template v-else>{{ initials }}</template>
  </span>
</template>
