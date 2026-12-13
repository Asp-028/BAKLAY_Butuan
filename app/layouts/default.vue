<template>
  <div class="app-shell">
    <a class="skip-link" href="#main-content">Skip to main content</a>
    <div class="global-nav">
      <div class="global-nav-inner">
        <AppNavbar />
      </div>
    </div>
    <div id="main-content" tabindex="-1">
      <slot />
    </div>
    <AppFooter />
    <FavoriteLoginPrompt />
  </div>
</template>
