<template>
  <div class="hero">
    <PlaceImage
      alt="Aerial view of Butuan City beside the Agusan River"
      class="hero-background"
      eager
      fallback="Butuan greenery / river landscape"
      src="/images/home/butuan-hero-landscape.webp"
    />
    <div class="hero-copy">
      <p class="eyebrow">COME, WALK WITH US</p>
      <h1>Explore Butuan City.</h1>
      <p class="hero-description">
        Discover local destinations, find places to eat and stay, and share experiences with a
        community that loves Butuan.
      </p>
      <SearchBox />
    </div>
    <div class="hero-note">
      <span>Baklay sa Butuan</span>
      <small>Wander · Discover · Connect</small>
    </div>
  </div>
</template>
