<template>
  <div class="app-shell">
    <div class="global-nav">
      <div class="global-nav-inner">
        <AppNavbar />
      </div>
    </div>
    <slot />
    <AppFooter />
    <FavoriteLoginPrompt />
  </div>
</template>
