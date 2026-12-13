<script setup lang="ts">
// Shared log in / sign up screen. This is a prototype: nothing is sent to a
// server and no password is stored.
const props = defineProps<{ mode: "login" | "register" }>();

const { signIn } = useSession();
const { theme } = useTheme();

const isLogin = computed(() => props.mode === "login");
const logoSrc = computed(() =>
  theme.value === "dark"
    ? "/images/branding/baklay-butuan-logo-dark.webp"
    : "/images/branding/baklay-butuan-logo.webp",
);

const name = ref("");
const email = ref("");
const password = ref("");
const confirmation = ref("");
const showPassword = ref(false);
const error = ref("");
const notice = ref("");

function validate() {
  if (!email.value.trim().includes("@")) return "Enter a valid email address.";
  if (password.value.length < 6) return "Password must contain at least 6 characters.";
  if (!isLogin.value && !name.value.trim()) return "Enter your name.";
  if (!isLogin.value && password.value !== confirmation.value) return "Passwords do not match.";
  return "";
}

function submit() {
  error.value = validate();
  if (error.value) return;
  signIn(email.value.trim().toLowerCase(), isLogin.value ? undefined : name.value.trim());
  navigateTo("/");
}

function forgotPassword() {
  notice.value = "Password recovery is simulated in this prototype. No reset email was sent.";
}
</script>

<template>
  <main class="auth-page">
    <div class="auth-decoration auth-decoration-one" />
    <div class="auth-decoration auth-decoration-two" />
    <ThemeToggle variant="auth" />
    <section class="auth-container" aria-labelledby="auth-title">
      <NuxtLink class="auth-brand" to="/login">
        <img alt="Baklay Butuan — Wander, Discover, Connect" :src="logoSrc" />
      </NuxtLink>
      <p class="eyebrow">PROTOTYPE ACCOUNT</p>
      <h1 id="auth-title">{{ isLogin ? "Welcome back" : "Join Baklay Butuan" }}</h1>
      <p class="auth-intro">
        {{
          isLogin
            ? "Sign in to continue sharing your Butuan discoveries."
            : "Create a prototype profile to save and share experiences."
        }}
      </p>
      <form class="auth-form" novalidate @submit.prevent="submit">
        <FormField v-if="!isLogin" label="NAME">
          <input v-model="name" name="name" placeholder="Your display name" type="text" />
        </FormField>
        <FormField label="EMAIL">
          <input v-model="email" name="email" placeholder="you@example.com" type="email" />
        </FormField>
        <FormField label="PASSWORD">
          <span class="password-field">
            <input
              v-model="password"
              name="password"
              placeholder="Enter your password"
              :type="showPassword ? 'text' : 'password'"
            />
            <button type="button" @click="showPassword = !showPassword">
              {{ showPassword ? "Hide" : "Show" }}
            </button>
          </span>
        </FormField>
        <FormField v-if="!isLogin" label="CONFIRM PASSWORD">
          <input v-model="confirmation" name="confirmation" placeholder="Repeat your password" type="password" />
        </FormField>
        <p v-if="error" class="form-error" role="alert">{{ error }}</p>
        <p v-if="notice" class="form-notice" role="status">{{ notice }}</p>
        <AppButton class="auth-submit" type="submit">
          {{ isLogin ? "Log in" : "Create prototype account" }}
        </AppButton>
      </form>
      <button v-if="isLogin" class="forgot-button" type="button" @click="forgotPassword">Forgot password?</button>
      <p class="auth-switch">
        {{ isLogin ? "Need an account? " : "Already joined? "
        }}<NuxtLink :to="isLogin ? '/register' : '/login'">{{ isLogin ? "Sign up" : "Log in" }}</NuxtLink>
      </p>
      <p class="prototype-disclaimer">Prototype only. No account or password is stored or verified.</p>
    </section>
  </main>
</template>
