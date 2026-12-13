// Motion helpers that need a little script: the navigation bar shadow and
// sections that fade up as they scroll into view. Reduced motion is respected.

// Elements that fade up as they come into view.
const REVEAL_SELECTORS = [
  ".featured-section .section-heading",
  ".featured-grid > .place-card",
  ".community-intro",
  ".review-card",
  ".heritage-copy",
  ".heritage-visual",
  ".results-heading",
  ".results-grid > .result-card",
  ".feed-toolbar",
  ".review-feed > .feed-card",
  ".detail-main",
  ".place-info-card",
  ".detail-section-heading",
  ".place-review-grid > .place-review",
  ".profile-section-heading",
  ".profile-review-list > .profile-review-card",
  ".profile-empty-inline",
].join(",");

export default defineNuxtPlugin((nuxtApp) => {
  // The navigation bar casts a shadow once the page has scrolled.
  const updateHeader = () => {
    document.querySelector(".global-nav")?.toggleAttribute("data-scrolled", window.scrollY > 8);
  };
  window.addEventListener("scroll", updateHeader, { passive: true });
  nuxtApp.hook("page:finish", updateHeader);

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reduceMotion || !("IntersectionObserver" in window)) return;

  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        (entry.target as HTMLElement).dataset.reveal = "shown";
        observer.unobserve(entry.target);
      }
    },
    { rootMargin: "0px 0px -6% 0px", threshold: 0.08 },
  );

  // Mark new elements as pending; items in the same group enter one after another.
  function scan() {
    document.querySelectorAll<HTMLElement>(REVEAL_SELECTORS).forEach((element) => {
      if (element.dataset.reveal) return;
      const group = Array.from(element.parentElement?.children ?? []).filter((sibling) =>
        sibling.matches(REVEAL_SELECTORS),
      );
      const index = Math.min(Math.max(group.indexOf(element), 0), 5);
      element.style.setProperty("--reveal-delay", `${index * 70}ms`);
      element.dataset.reveal = "pending";
      observer.observe(element);
    });
  }

  let queued = false;
  const queueScan = () => {
    if (queued) return;
    queued = true;
    requestAnimationFrame(() => {
      queued = false;
      scan();
    });
  };

  nuxtApp.hook("app:mounted", () => {
    scan();
    new MutationObserver(queueScan).observe(document.body, { childList: true, subtree: true });
  });
});
