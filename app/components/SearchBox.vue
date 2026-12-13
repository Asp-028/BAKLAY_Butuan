<script setup lang="ts">
import { establishments } from "~/data/establishments";

// Destination search with live suggestions. Submitting opens the Explore page.
const props = withDefaults(defineProps<{ initialValue?: string; compact?: boolean }>(), {
  initialValue: "",
  compact: false,
});

const query = ref(props.initialValue);
const open = ref(false);

watch(
  () => props.initialValue,
  (value) => {
    query.value = value;
  },
);

const matches = computed(() => {
  const normalized = query.value.trim().toLowerCase();
  if (!normalized) return establishments.slice(0, 4);
  return establishments
    .filter(
      (place) =>
        place.name.toLowerCase().includes(normalized) ||
        place.category.toLowerCase().includes(normalized),
    )
    .slice(0, 5);
});

function submit() {
  navigateTo(`/explore?q=${encodeURIComponent(query.value.trim())}`);
  open.value = false;
}

function choose(name: string) {
  query.value = name;
  open.value = false;
}

function onInput() {
  open.value = true;
}

// Hide the suggestions when focus leaves the search box.
function onFocusOut(event: FocusEvent) {
  const next = event.relatedTarget as Node | null;
  if (!next || !(event.currentTarget as HTMLElement).contains(next)) open.value = false;
}
</script>

<template>
  <div
    :class="['search-combobox', { 'search-combobox--compact': compact }]"
    @focusout="onFocusOut"
    @keydown.esc="open = false"
  >
    <form class="search-bar" @submit.prevent="submit">
      <AppIcon name="search" :size="22" />
      <input
        v-model="query"
        aria-autocomplete="list"
        aria-controls="establishment-suggestions"
        :aria-expanded="open"
        aria-label="Search Butuan"
        placeholder="Search tourist spots, hotels, cafés, restaurants..."
        role="combobox"
        type="search"
        @focus="open = true"
        @input="onInput"
      />
      <button type="submit" aria-label="Submit search">Search</button>
    </form>
    <div v-if="open" id="establishment-suggestions" class="suggestions" role="listbox">
      <template v-if="matches.length">
        <button
          v-for="place in matches"
          :key="place.name"
          class="suggestion"
          role="option"
          type="button"
          @mousedown.prevent
          @click="choose(place.name)"
        >
          <span class="suggestion-icon">
            <AppIcon :name="categoryIcon(place.category)" :size="18" />
          </span>
          <span>
            <strong>{{ place.name }}</strong>
            <small>{{ place.category }} · Butuan City</small>
          </span>
        </button>
      </template>
      <div v-else class="suggestion-empty">
        <AppIcon name="search" :size="20" />
        <span>
          <strong>No establishments found</strong>
          <small>Try another name or category.</small>
        </span>
      </div>
    </div>
  </div>
</template>
