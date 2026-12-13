<script setup lang="ts">
import type { IconName } from "~/types";

withDefaults(defineProps<{ name: IconName; size?: number }>(), { size: 20 });
</script>

<template>
  <svg
    aria-hidden="true"
    fill="none"
    :height="size"
    viewBox="0 0 24 24"
    :width="size"
    stroke="currentColor"
    stroke-linecap="round"
    stroke-linejoin="round"
    stroke-width="1.8"
  >
    <component :is="shape.tag" v-for="(shape, index) in iconShapes[name]" :key="index" v-bind="shape.attrs" />
  </svg>
</template>
