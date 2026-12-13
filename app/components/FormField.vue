<script setup lang="ts">
// Wraps a form control in its visible label.
defineProps<{ label: string }>();
</script>

<template>
  <label>{{ label }}<slot /></label>
</template>
