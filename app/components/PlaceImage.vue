<script setup lang="ts">
// A photo that fades in once it has loaded, and falls back to a labelled
// placeholder when it is missing or broken.
const props = withDefaults(
  defineProps<{ src?: string; alt: string; fallback: string; eager?: boolean }>(),
  { src: undefined, eager: false },
);

const failed = ref(false);
const loaded = ref(false);
const image = ref<HTMLImageElement | null>(null);

watch(
  () => props.src,
  () => {
    failed.value = false;
    loaded.value = false;
  },
);

// A cached photo can finish loading before the load listener is attached.
watch(
  image,
  (element) => {
    if (element?.complete && element.naturalWidth > 0) loaded.value = true;
  },
  { immediate: true, flush: "post" },
);
</script>

<template>
  <ImagePlaceholder v-if="!src || failed" :label="fallback" />
  <div v-else class="place-image">
    <img
      ref="image"
      :alt="alt"
      :data-loaded="loaded || undefined"
      decoding="async"
      :fetchpriority="eager ? 'high' : undefined"
      :loading="eager ? 'eager' : 'lazy'"
      :src="src"
      @error="failed = true"
      @load="loaded = true"
    />
  </div>
</template>
