// Authentication gate backed by the Pinia auth store.
// Preserve the existing sign-in-first browsing policy.

const AUTH_ROUTES = ["/login", "/register"];

export default defineNuxtRouteMiddleware((to) => {
  const authStore = useAuthStore();
  const isAuthRoute = AUTH_ROUTES.includes(to.path);

  if (!authStore.isAuthenticated && !isAuthRoute) {
    return navigateTo("/login", { replace: true });
  }

  if (authStore.isAuthenticated && isAuthRoute) {
    return navigateTo("/", { replace: true });
  }
});