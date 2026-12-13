// Motion helpers that need a little script.
export default defineNuxtPlugin((nuxtApp) => {
  // The navigation bar casts a shadow once the page has scrolled.
  const updateHeader = () => {
    document.querySelector(".global-nav")?.toggleAttribute("data-scrolled", window.scrollY > 8);
  };
  window.addEventListener("scroll", updateHeader, { passive: true });
  nuxtApp.hook("page:finish", updateHeader);
});
