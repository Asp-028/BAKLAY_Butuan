<template>
  <section aria-labelledby="heritage-title" class="heritage-section">
    <div class="heritage-accent" />
    <div class="heritage-shell">
      <div class="heritage-copy">
        <p class="heritage-eyebrow">ROOTED IN HISTORY</p>
        <h2 id="heritage-title">Follow the Legacy of the Balangay.</h2>
        <p>
          Discover Butuan's maritime heritage, living culture, and local stories shaped by
          centuries of journeys across the sea.
        </p>
        <NuxtLink class="heritage-button" :to="placePath('Balangay Boat / Maritime Heritage')">
          Explore Our Heritage <AppIcon name="arrow" :size="18" />
        </NuxtLink>
      </div>
      <div id="heritage" class="heritage-visual">
        <PlaceImage
          alt="Traditional wooden Balangay boat with colorful sails and the Philippine flag"
          fallback="Balangay boat / maritime heritage"
          src="/images/heritage/balangay-maritime-heritage.webp"
        />
        <span class="heritage-tag"><AppIcon name="camera" :size="17" /> The story of a seafaring city</span>
      </div>
    </div>
  </section>
</template>
