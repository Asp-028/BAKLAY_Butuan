<script setup lang="ts">
import { establishments } from "~/data/establishments";
import type { Role } from "~/types";

// Shared log in / sign up screen. This is a prototype: nothing is sent to a
// server and no password is stored.
const props = defineProps<{ mode: "login" | "register" }>();

const session = useSession();
const { signIn } = session;
const { theme } = useTheme();

const isLogin = computed(() => props.mode === "login");
const logoSrc = computed(() =>
  theme.value === "dark"
    ? "/images/branding/baklay-butuan-logo-dark.webp"
    : "/images/branding/baklay-butuan-logo.webp",
);

const roleOptions = [
  { value: "client", label: "Client: book and message places" },
  { value: "establishment", label: "Establishment: manage a place" },
];
const establishmentNames = establishments.map((place) => place.name);

const role = ref<Role>("client");
const establishment = ref("");
const name = ref("");
const email = ref("");
const password = ref("");
const confirmation = ref("");
const showPassword = ref(false);
const error = ref("");
const notice = ref("");

const accountId = computed(() => email.value.trim().toLowerCase());

function validate() {
  if (!email.value.trim().includes("@")) return "Enter a valid email address.";
  if (password.value.length < 6) return "Password must contain at least 6 characters.";
  if (!isLogin.value && !name.value.trim()) return "Enter your name.";
  if (!isLogin.value && password.value !== confirmation.value) return "Passwords do not match.";
  if (!isLogin.value && role.value === "establishment" && !establishment.value) {
    return "Choose the establishment you manage.";
  }
  if (!isLogin.value && readItem(storageKeys.account(accountId.value))) {
    return "An account with this email already exists. Log in instead.";
  }
  return "";
}

function submit() {
  error.value = validate();
  if (error.value) return;
  if (isLogin.value) {
    signIn(accountId.value);
  } else if (role.value === "establishment") {
    signIn(accountId.value, name.value.trim(), { role: "establishment", establishment: establishment.value });
  } else {
    signIn(accountId.value, name.value.trim(), { role: "client" });
  }
  navigateTo(session.role.value === "establishment" ? "/bookings" : "/");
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
        <template v-if="!isLogin">
          <SelectField v-model="role" label="ACCOUNT TYPE" name="role" :options="roleOptions" />
          <SelectField
            v-if="role === 'establishment'"
            v-model="establishment"
            label="ESTABLISHMENT"
            name="establishment"
            :options="establishmentNames"
            placeholder="Select the place you manage"
          />
        </template>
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
