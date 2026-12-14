<script setup lang="ts">
import type { ReviewViewModel } from "~/types";

// Shows the current photo and name for the signed-in author's own reviews.
const props = defineProps<{ review: ReviewViewModel }>();
const { user, profile, profileImage } = useSession();
const isOwnReview = computed(() => Boolean(user.value) && props.review.authorId === user.value);
</script>

<template>
  <UserAvatar
    :image="isOwnReview ? profileImage : review.avatarUrl"
    :name="isOwnReview ? profile.name : review.name"
  />
</template>
