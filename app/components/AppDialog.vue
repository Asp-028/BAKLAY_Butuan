<script setup lang="ts">
// Modal dialog shell: backdrop, close button and keyboard support.
defineProps<{ dialogClass: string; labelledby: string }>();
const emit = defineEmits<{ close: [] }>();

const dialog = ref<HTMLElement | null>(null);
useDialog(dialog, () => emit("close"));
</script>

<template>
  <div class="modal-backdrop" role="presentation" @mousedown="emit('close')">
    <div
      ref="dialog"
      :aria-labelledby="labelledby"
      aria-modal="true"
      :class="dialogClass"
      role="dialog"
      tabindex="-1"
      @mousedown.stop
    >
      <button aria-label="Close" class="modal-close" type="button" @click="emit('close')">×</button>
      <slot />
    </div>
  </div>
</template>
