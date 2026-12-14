
<script setup lang="ts">
const props = defineProps<{
  mode: "login" | "register";
}>();

const {
  signIn,
  register,
  loading,
  isAuthenticated,
  error: authError,
} = useSession();

const { theme } = useTheme();

const isLogin = computed(() => props.mode === "login");

const logoSrc = computed(() =>
  theme.value === "dark"
    ? "/images/branding/baklay-butuan-logo-dark.webp"
    : "/images/branding/baklay-butuan-logo.webp"
);

const name = ref("");
const email = ref("");
const password = ref("");
const confirmation = ref("");
const showPassword = ref(false);
const error = ref("");
const notice = ref("");

function validate() {
  const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  if (!emailPattern.test(email.value.trim())) {
    return "Enter a valid email address.";
  }

  if (!password.value.trim()) {
    return "Enter your password.";
  }

  if (!isLogin.value) {
    if (!name.value.trim()) {
      return "Enter your name.";
    }

    if (password.value.length < 8) {
      return "Password must contain at least 8 characters.";
    }

    if (password.value !== confirmation.value) {
      return "Passwords do not match.";
    }
  }

  return "";
}

async function submit() {
  if (loading.value) return;

  notice.value = "";
  error.value = validate();

  if (error.value) return;

  const payload = {
    email: email.value.trim().toLowerCase(),
    password: password.value,
  };

  const account = isLogin.value
    ? await signIn(payload)
    : await register({
        ...payload,
        name: name.value.trim(),
      });

  if (!account || !isAuthenticated.value) {
    error.value =
      authError.value ??
      "Authentication failed. Please try again.";
    return;
  }

  password.value = "";
  confirmation.value = "";

  // Establishment-specific routing will be enabled
  // when the bookings interface is API-integrated.
  await navigateTo("/", { replace: true });
}

function forgotPassword() {
  notice.value =
    "Password recovery is not available in the current mock API.";
}
</script>

<template>
  <main class="auth-page">
    <div class="auth-decoration auth-decoration-one" />
    <div class="auth-decoration auth-decoration-two" />

    <ThemeToggle variant="auth" />

    <section class="auth-container" aria-labelledby="auth-title">
      <NuxtLink class="auth-brand" to="/login">
        <img
          alt="Baklay Butuan — Wander, Discover, Connect"
          :src="logoSrc"
        />
      </NuxtLink>

      <p class="eyebrow">BAKLAY BUTUAN ACCOUNT</p>

      <h1 id="auth-title">
        {{ isLogin ? "Welcome back" : "Join Baklay Butuan" }}
      </h1>

      <p class="auth-intro">
        {{
          isLogin
            ? "Sign in to continue sharing your Butuan discoveries."
            : "Create a client account to save and share experiences."
        }}
      </p>

      <form class="auth-form" novalidate @submit.prevent="submit">
        <FormField v-if="!isLogin" label="NAME">
          <input
            v-model="name"
            name="name"
            placeholder="Your display name"
            type="text"
            autocomplete="name"
          />
        </FormField>

        <FormField label="EMAIL">
          <input
            v-model="email"
            name="email"
            placeholder="you@example.com"
            type="email"
            autocomplete="email"
          />
        </FormField>

        <FormField label="PASSWORD">
          <span class="password-field">
            <input
              v-model="password"
              name="password"
              placeholder="Enter your password"
              :type="showPassword ? 'text' : 'password'"
              :autocomplete="isLogin ? 'current-password' : 'new-password'"
            />

            <button
              type="button"
              :aria-pressed="showPassword"
              @click="showPassword = !showPassword"
            >
              {{ showPassword ? "Hide" : "Show" }}
            </button>
          </span>
        </FormField>

        <FormField v-if="!isLogin" label="CONFIRM PASSWORD">
          <input
            v-model="confirmation"
            name="confirmation"
            placeholder="Repeat your password"
            type="password"
            autocomplete="new-password"
          />
        </FormField>

        <p v-if="error" class="form-error" role="alert">
          {{ error }}
        </p>

        <p v-if="notice" class="form-notice" role="status">
          {{ notice }}
        </p>

        <AppButton
          class="auth-submit"
          type="submit"
          :disabled="loading"
          :aria-busy="loading"
        >
          {{
            loading
              ? isLogin
                ? "Logging in..."
                : "Creating account..."
              : isLogin
                ? "Log in"
                : "Create account"
          }}
        </AppButton>
      </form>

      <button
        v-if="isLogin"
        class="forgot-button"
        type="button"
        @click="forgotPassword"
      >
        Forgot password?
      </button>

      <p class="auth-switch">
        {{ isLogin ? "Need an account? " : "Already joined? " }}
        <NuxtLink :to="isLogin ? '/register' : '/login'">
          {{ isLogin ? "Sign up" : "Log in" }}
        </NuxtLink>
      </p>

      <p v-if="!isLogin" class="form-notice">
        Establishment accounts require authorized provisioning.
      </p>

      <p class="prototype-disclaimer">
        Development environment only. Accounts are verified
        using the mock API. Do not use real passwords.
      </p>
    </section>
  </main>
</template>
