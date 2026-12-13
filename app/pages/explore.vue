<script setup lang="ts">
import { categoryNames, establishments } from "~/data/establishments";

useHead({ title: "Explore · Baklay Butuan" });

const route = useRoute();

const queryParam = (key: string) => (typeof route.query[key] === "string" ? route.query[key] : "");
const query = computed(() => queryParam("q"));

// Category comes from the link that opened the page (e.g. a home shortcut).
const category = ref(queryParam("category") || "All");
const rating = ref("All");

watch(
  () => route.query,
  () => {
    category.value = queryParam("category") || "All";
  },
);

const filters = ["All", ...categoryNames];
const ratingOptions = [
  "All",
  { value: "4.5", label: "4.5 and up" },
  { value: "4.7", label: "4.7 and up" },
  { value: "4.9", label: "4.9 and up" },
];

const results = computed(() => {
  const normalized = query.value.trim().toLowerCase();
  return establishments.filter((place) => {
    const matchesQuery =
      !normalized ||
      `${place.name} ${place.category} ${place.location} ${place.description}`
        .toLowerCase()
        .includes(normalized);
    const matchesCategory = category.value === "All" || place.category === category.value;
    const matchesRating = rating.value === "All" || Number(place.rating) >= Number(rating.value);
    return matchesQuery && matchesCategory && matchesRating;
  });
});

function clearFilters() {
  category.value = "All";
  rating.value = "All";
}
</script>

<template>
  <main class="directory-page">
    <section class="page-hero">
      <div class="page-width">
        <p class="eyebrow">DISCOVER BUTUAN</p>
        <h1>Search Results</h1>
        <p>Find local places to visit, stay, eat, and enjoy throughout Butuan City.</p>
        <SearchBox compact :initial-value="query" />
      </div>
    </section>
    <section class="results-section page-width">
      <div class="results-heading">
        <div>
          <p class="eyebrow">PLACES TO EXPLORE</p>
          <h2>{{ query ? `Results for “${query}”` : "All establishments" }}</h2>
        </div>
        <span aria-live="polite">{{ results.length }} places</span>
      </div>
      <div class="results-controls">
        <div class="filter-row" role="group" aria-label="Filter by category">
          <button
            v-for="filter in filters"
            :key="filter"
            :aria-pressed="category === filter"
            :class="category === filter ? 'filter-button is-active' : 'filter-button'"
            type="button"
            @click="category = filter"
          >
            {{ filter === "Accommodations" ? "Hotels" : filter }}
          </button>
        </div>
        <SelectField v-model="rating" class="rating-filter" label="Minimum rating" :options="ratingOptions" />
        <button
          class="clear-button"
          :disabled="category === 'All' && rating === 'All'"
          type="button"
          @click="clearFilters"
        >
          Clear Filters
        </button>
      </div>
      <div v-if="results.length" class="results-grid">
        <DestinationResultCard v-for="place in results" :key="place.name" :place="place" />
      </div>
      <div v-else class="no-results">
        <span class="no-results-icon">
          <AppIcon name="search" :size="26" />
        </span>
        <h3>No places found</h3>
        <p>Try a different establishment name, category, or shorter keyword.</p>
        <AppButton to="/explore">Browse all places</AppButton>
      </div>
      <div class="back-actions">
        <AppButton to="/" variant="secondary">← Back to Home</AppButton>
      </div>
    </section>
  </main>
</template>
