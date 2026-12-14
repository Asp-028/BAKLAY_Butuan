
<script setup lang="ts">
const props = withDefaults(
  defineProps<{
    initialDestinationId?: string;
  }>(),
  {
    initialDestinationId: "",
  },
);

const emit = defineEmits<{
  close: [];
}>();

const {
  destinations,
  loading,
  error: feedError,
  reviewLoading,
  reviewError,
  refreshReviews,
  addReview,
} = useReviews();

const { user, isClient } = useSession();

const destinationId = ref(props.initialDestinationId);
const stars = ref(0);
const text = ref("");
const error = ref("");
const submitted = ref(false);
const submitting = ref(false);

const busy = computed(
  () =>
    loading.value ||
    reviewLoading.value ||
    submitting.value,
);

const characterCount = computed(
  () => Array.from(text.value.trim()).length,
);

const selectedDestination = computed(() =>
  destinations.value.find(
    (place) => place.id === destinationId.value,
  ),
);

const destinationOptions = computed(() =>
  destinations.value.map((place) => ({
    value: place.id,
    label: place.name,
  })),
);

onMounted(refreshReviews);

watch([user, isClient], () => {
  emit("close");
});

function validate() {
  if (!isClient.value) {
    return "Only client accounts can submit reviews.";
  }

  if (!selectedDestination.value) {
    return "Choose a valid destination.";
  }

  if (
    !Number.isInteger(stars.value) ||
    stars.value < 1 ||
    stars.value > 5
  ) {
    return "Choose a star rating from 1 to 5.";
  }

  if (characterCount.value < 20) {
    return "Review comment must be at least 20 characters.";
  }

  if (characterCount.value > 1000) {
    return "Review comment must be 1000 characters or fewer.";
  }

  return "";
}

async function submit() {
  if (busy.value) return;

  error.value = validate();

  if (error.value) return;

  submitting.value = true;

  try {
    const review = await addReview({
      destinationId: destinationId.value,
      rating: stars.value,
      comment: text.value.trim(),
    });

    if (!review) {
      error.value =
        reviewError.value ?? "Unable to submit review.";

      return;
    }

    submitted.value = true;
  } catch {
    error.value = "Failed to submit review.";
  } finally {
    submitting.value = false;
  }
}

function closeModal() {
  if (!submitting.value) {
    emit("close");
  }
}
</script>

<template>
  <div
    class="modal-backdrop"
    role="presentation"
    @mousedown="closeModal"
  >
    <div
      aria-labelledby="review-modal-title"
      aria-modal="true"
      class="review-modal"
      role="dialog"
      @mousedown.stop
    >
      <button
        class="modal-close"
        type="button"
        aria-label="Close"
        :disabled="submitting"
        @click="closeModal"
      >
        ×
      </button>

      <div v-if="submitted" class="confirmation-state">
        <span class="confirmation-icon">✓</span>

        <p class="eyebrow">REVIEW RECEIVED</p>

        <h2 id="review-modal-title">
          Thank you for sharing.
        </h2>

        <p>
          Your review has been saved successfully
          to the mock API.
        </p>

        <AppButton @click="closeModal">
          Done
        </AppButton>
      </div>

      <template v-else>
        <p class="eyebrow">SHARE YOUR EXPERIENCE</p>

        <h2 id="review-modal-title">
          Write a Review
        </h2>

        <p class="modal-intro">
          Share your honest experience to help
          others discover Butuan.
        </p>

        <div v-if="!isClient" role="alert">
          <p>Only client accounts can submit reviews.</p>

          <AppButton @click="closeModal">
            Close
          </AppButton>
        </div>

        <div v-else-if="loading" role="status">
          <p>Loading destinations...</p>
        </div>

        <div v-else-if="feedError" role="alert">
          <p class="form-error">{{ feedError }}</p>

          <AppButton @click="refreshReviews">
            Try Again
          </AppButton>
        </div>

        <form
          v-else
          class="review-form"
          novalidate
          @submit.prevent="submit"
        >
          <SelectField
            v-model="destinationId"
            label="Destination"
            name="destination"
            :options="destinationOptions"
            placeholder="Select a destination"
          />

          <p
            v-if="selectedDestination?.isBookable"
            class="prototype-note"
          >
            A completed booking is required to
            review this destination.
          </p>

          <fieldset :disabled="busy">
            <legend>Your rating</legend>

            <div class="star-picker">
              <button
                v-for="star in 5"
                :key="star"
                :aria-label="`${star} star${star > 1 ? 's' : ''}`"
                :aria-pressed="star === stars"
                :class="{ 'is-selected': star <= stars }"
                type="button"
                @click="stars = star"
              >
                <AppIcon name="star" :size="24" />
              </button>
            </div>
          </fieldset>

          <FormField label="Your review">
            <textarea
              v-model="text"
              name="review"
              rows="5"
              :disabled="busy"
              placeholder="What should other visitors know?"
            />
          </FormField>

          <small>
            {{ characterCount }}/1000 characters
            · Minimum 20 characters
          </small>

          <p class="prototype-note">
            Review titles and photo attachments
            are not supported by the current mock API.
          </p>

          <p
            v-if="error"
            class="form-error"
            role="alert"
          >
            {{ error }}
          </p>

          <div class="form-actions">
            <AppButton
              type="submit"
              :disabled="busy"
            >
              {{ submitting ? "Submitting..." : "Submit Review" }}
            </AppButton>

            <AppButton
              type="button"
              variant="secondary"
              :disabled="submitting"
              @click="closeModal"
            >
              Cancel
            </AppButton>
          </div>
        </form>
      </template>
    </div>
  </div>
</template>
