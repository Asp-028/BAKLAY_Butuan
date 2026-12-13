<script setup lang="ts">
// Primary or secondary button. Pass `to` to render a link that looks like a button.
withDefaults(
  defineProps<{
    to?: string;
    variant?: "primary" | "secondary";
    type?: "button" | "submit";
  }>(),
  { to: undefined, variant: "primary", type: "button" },
);
</script>

<template>
  <NuxtLink v-if="to" :class="`${variant}-button`" :to="to"><slot /></NuxtLink>
  <button v-else :class="`${variant}-button`" :type="type"><slot /></button>
</template>
