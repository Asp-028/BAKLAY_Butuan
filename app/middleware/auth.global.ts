// Prototype sign-in gate: visitors sign in before browsing, and signed-in
// users skip the sign-in pages.
const AUTH_ROUTES = ["/login", "/register"];

export default defineNuxtRouteMiddleware((to) => {
  const user = useUserState();
  const isAuthRoute = AUTH_ROUTES.includes(to.path);

  if (!user.value && !isAuthRoute) return navigateTo("/login", { replace: true });
  if (user.value && isAuthRoute) return navigateTo("/", { replace: true });
});
