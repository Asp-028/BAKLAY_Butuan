<script setup lang="ts">
// Modal dialog shell: backdrop, close button and keyboard support.
const props = defineProps<{ dialogClass: string; labelledby: string; closeDisabled?: boolean }>();
const emit = defineEmits<{ close: [] }>();

const dialog = ref<HTMLElement | null>(null);
function requestClose() {
  if (!props.closeDisabled) emit("close");
}
useDialog(dialog, requestClose);
</script>

<template>
  <div class="modal-backdrop" role="presentation" @mousedown="requestClose">
    <div
      ref="dialog"
      :aria-labelledby="labelledby"
      aria-modal="true"
      :class="dialogClass"
      role="dialog"
      tabindex="-1"
      @mousedown.stop
    >
      <button aria-label="Close" class="modal-close" type="button" :disabled="closeDisabled" @click="requestClose">×</button>
      <slot />
    </div>
  </div>
</template>
