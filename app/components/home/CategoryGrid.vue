<script setup lang="ts">
import type { CategoryName, IconName } from "~/types";

// Shortcut tiles that open the directory filtered by category.
const categories: { label: string; category: CategoryName; icon: IconName }[] = [
  { label: "Tourist Spots", category: "Tourist Spots", icon: "compass" },
  { label: "Hotels", category: "Accommodations", icon: "bed" },
  { label: "Cafés", category: "Cafés", icon: "coffee" },
  { label: "Restaurants", category: "Restaurants", icon: "cutlery" },
];
</script>

<template>
  <div class="category-grid" role="group" aria-label="Browse by category">
    <NuxtLink
      v-for="{ label, category, icon } in categories"
      :key="label"
      class="category"
      :to="{ path: '/explore', query: { category } }"
    >
      <span class="category-icon">
        <AppIcon :name="icon" :size="21" />
      </span>
      <span>{{ label }}</span>
      <AppIcon name="arrow" :size="17" />
    </NuxtLink>
  </div>
</template>
