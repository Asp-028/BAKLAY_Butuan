<script setup lang="ts">
import { establishments, findEstablishment } from "~/data/establishments";

// "Write a Review" dialog with validation. Reviews are kept in this browser.
const props = withDefaults(defineProps<{ initialEstablishment?: string }>(), {
  initialEstablishment: "",
});
const emit = defineEmits<{ close: [] }>();

const { addReview } = useReviews();
const { user, profile, profileImage } = useSession();

const establishmentNames = establishments.map((place) => place.name);

const submitted = ref(false);
const error = ref("");
const establishment = ref(props.initialEstablishment);
const stars = ref(0);
const title = ref("");
const text = ref("");
const photoInput = ref<HTMLInputElement | null>(null);

function validate() {
  if (!establishment.value) return "Choose an establishment.";
  if (!stars.value) return "Choose a star rating from 1 to 5.";
  if (!title.value.trim()) return "Add a short review title.";
  if (text.value.trim().length < 10) return "Write at least 10 characters about your visit.";
  return "";
}

function submit() {
  error.value = validate();
  if (error.value) return;

  const place = findEstablishment(establishment.value);
  const photoUrls = Array.from(photoInput.value?.files ?? [])
    .filter((file) => file.size > 0)
    .map((file) => URL.createObjectURL(file));
  const name = profile.value.name || "Prototype Guest";

  addReview({
    initials: initialsOf(name),
    name,
    authorId: user.value ?? undefined,
    establishment: establishment.value,
    category: place?.category ?? "Tourist Spots",
    rating: stars.value,
    title: title.value.trim(),
    text: text.value.trim(),
    photo: photoUrls.length ? "Prototype uploaded photo" : "",
    photoUrls,
    avatarUrl: profileImage.value,
    prototype: true,
  });
  submitted.value = true;
}
</script>

<template>
  <div class="modal-backdrop" role="presentation" @mousedown="emit('close')">
    <div
      aria-labelledby="review-modal-title"
      aria-modal="true"
      class="review-modal"
      role="dialog"
      @mousedown.stop
    >
      <button class="modal-close" type="button" aria-label="Close" @click="emit('close')">×</button>
      <div v-if="submitted" class="confirmation-state">
        <span class="confirmation-icon">✓</span>
        <p class="eyebrow">REVIEW RECEIVED</p>
        <h2>Thank you for sharing.</h2>
        <p>
          Your review was added to this active prototype session. It is not uploaded or stored in a
          real database.
        </p>
        <AppButton @click="emit('close')">Return to Community</AppButton>
      </div>
      <template v-else>
        <p class="eyebrow">SHARE YOUR EXPERIENCE</p>
        <h2 id="review-modal-title">Write a Review</h2>
        <p class="modal-intro">Help others discover a place you enjoyed in Butuan.</p>
        <form class="review-form" novalidate @submit.prevent="submit">
          <SelectField
            v-model="establishment"
            label="Establishment"
            name="establishment"
            :options="establishmentNames"
            placeholder="Select an establishment"
          />
          <fieldset>
            <legend>Your rating</legend>
            <div class="star-picker">
              <button
                v-for="star in 5"
                :key="star"
                :aria-label="`${star} star${star > 1 ? 's' : ''}`"
                :class="{ 'is-selected': star <= stars }"
                type="button"
                @click="stars = star"
              >
                <AppIcon name="star" :size="24" />
              </button>
            </div>
          </fieldset>
          <FormField label="Review title">
            <input v-model="title" name="title" placeholder="Summarize your experience" type="text" />
          </FormField>
          <FormField label="Your review">
            <textarea v-model="text" name="review" rows="5" placeholder="What should other visitors know?" />
          </FormField>
          <label class="upload-area">
            <AppIcon name="camera" :size="23" />
            <span>
              <strong>Add an optional photo</strong>
              <small>Choose an image from your device</small>
            </span>
            <input ref="photoInput" accept="image/*" multiple name="photo" type="file" />
          </label>
          <p v-if="error" class="form-error">{{ error }}</p>
          <div class="form-actions">
            <AppButton type="submit">Submit Review</AppButton>
            <AppButton variant="secondary" @click="emit('close')">Cancel</AppButton>
          </div>
        </form>
      </template>
    </div>
  </div>
</template>
