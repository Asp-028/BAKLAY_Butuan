// Apply the saved theme before the first render.
export default defineNuxtPlugin(() => {
  const { theme, applyTheme } = useTheme();
  applyTheme(theme.value);
});
