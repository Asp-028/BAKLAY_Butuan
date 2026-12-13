<script setup lang="ts">
defineProps<{ label: string }>();
</script>

<template>
  <div class="image-placeholder" role="img" :aria-label="label">
    <AppIcon name="image" :size="22" />
    <span>{{ label }}</span>
  </div>
</template>
