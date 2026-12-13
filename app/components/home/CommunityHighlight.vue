<template>
  <section id="community" class="community-section">
    <div class="community-intro">
      <p class="eyebrow">SHARED BY LOCALS</p>
      <h2>Discover Together</h2>
      <p>Real stories, helpful tips, and new favorites—shared by people who know and love Butuan.</p>
      <AppButton to="/community">Join the Community <AppIcon name="arrow" :size="18" /></AppButton>
    </div>
    <article class="review-card">
      <PlaceImage
        alt="Agusan River waterfront and red bridge in Butuan City"
        fallback="Community review photo"
        src="/images/home/community-review-photo.webp"
      />
      <div class="review-content">
        <div class="review-meta">
          <UserAvatar name="Amihan M." />
          <span>
            <strong>Amihan M.</strong>
            <small>Local explorer · 2 days ago</small>
          </span>
          <span class="review-rating"><AppIcon name="star" :size="14" /> 4.9</span>
        </div>
        <blockquote>
          “A quiet morning by the river is one of the best ways to see a different side of Butuan.”
        </blockquote>
      </div>
    </article>
  </section>
</template>
