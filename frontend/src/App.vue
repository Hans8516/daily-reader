<template>
  <div class="min-h-screen bg-gray-50">
    <nav v-if="auth.isAuthenticated" class="bg-white border-b border-gray-200 px-6 py-4 flex items-center justify-between">
      <router-link to="/" class="text-lg font-semibold text-gray-900 tracking-tight">
        Daily Reader
      </router-link>
      <div class="flex items-center gap-4">
        <span class="text-sm text-gray-500">{{ auth.user?.name || auth.user?.email }}</span>
        <button
          @click="handleLogout"
          class="text-sm text-gray-500 hover:text-gray-900 transition-colors"
        >
          Sign out
        </button>
      </div>
    </nav>
    <router-view />
  </div>
</template>

<script setup>
import { useAuthStore } from './stores/auth.js';
import { useRouter } from 'vue-router';

const auth = useAuthStore();
const router = useRouter();

function handleLogout() {
  auth.logout();
  router.push('/login');
}
</script>
