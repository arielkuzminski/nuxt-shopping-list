<template>
  <form class="flex flex-col items-center justify-center h-full gap-3" @submit.prevent="login">
    <label for="password" class="dark:text-gray-300 text-lg">Hasło do listy</label>
    <input
      id="password"
      v-model="password"
      type="password"
      autocomplete="current-password"
      autofocus
      class="dark:bg-gray-700 rounded-md p-2 border-2 border-solid dark:text-gray-300 dark:border-gray-400"
    />
    <button
      type="submit"
      class="bg-transparent dark:text-gray-300 dark:border-gray-400 border-2 rounded-md p-2 min-w-20 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors disabled:opacity-50"
      :disabled="sending || !password.trim()"
    >
      Wejdź
    </button>
    <p v-if="wrong" class="text-red-500">Złe hasło</p>
  </form>
</template>

<script setup lang="ts">
const password = ref('');
const wrong = ref(false);
const sending = ref(false);

async function login() {
  sending.value = true;
  wrong.value = false;
  try {
    await $fetch('/api/login', { method: 'POST', body: { password: password.value } });
    await navigateTo('/', { external: true });
  } catch {
    wrong.value = true;
  } finally {
    sending.value = false;
  }
}
</script>
