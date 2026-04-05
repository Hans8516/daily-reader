<template>
  <div class="max-w-2xl mx-auto px-4 py-10">

    <!-- Back -->
    <router-link to="/" class="inline-flex items-center gap-1.5 text-sm text-gray-500 hover:text-gray-900 mb-6 transition-colors">
      ← Library
    </router-link>

    <!-- Loading -->
    <div v-if="loading" class="text-center py-20">
      <div class="inline-block w-6 h-6 border-2 border-gray-300 border-t-gray-900 rounded-full animate-spin mb-3"></div>
      <p class="text-sm text-gray-500 font-medium">Summarizing with Gemma 4...</p>
      <p class="text-xs text-gray-400 mt-1">First open takes a moment. Next chunks pre-load automatically.</p>
    </div>

    <!-- Finished -->
    <div v-else-if="chunk?.finished" class="text-center py-20">
      <p class="text-5xl mb-4">🎉</p>
      <h2 class="text-xl font-bold text-gray-900">All done!</h2>
      <p class="text-gray-500 text-sm mt-2">You've finished reading this document.</p>
      <div class="mt-6 flex items-center justify-center gap-3">
        <button
          @click="handlePrev"
          :disabled="marking"
          class="text-sm border border-gray-300 text-gray-700 px-4 py-2.5 rounded-lg hover:border-gray-500 transition-colors disabled:opacity-50"
        >
          ← Go back
        </button>
        <router-link
          to="/"
          class="bg-gray-900 text-white text-sm font-medium px-5 py-2.5 rounded-lg hover:bg-gray-800 transition-colors"
        >
          Back to Library
        </router-link>
      </div>
    </div>

    <!-- Chunk view -->
    <div v-else-if="chunk">
      <!-- Title + progress -->
      <div class="mb-6">
        <h1 class="text-xl font-bold text-gray-900">Today's Reading</h1>
        <p class="text-sm text-gray-400 mt-1">
          Chunk {{ chunk.orderIndex + 1 }} of {{ chunk.totalChunks }}
        </p>
        <ProgressBar :current="chunk.orderIndex" :total="chunk.totalChunks" class="mt-3" />
      </div>

      <!-- Chunk card -->
      <ChunkCard :chunk="chunk" :retrying="retrying" @retry="handleRetry" />

      <!-- Actions -->
      <div class="mt-6 flex items-center justify-between">
        <div class="flex items-center gap-3">
          <button
            @click="handlePrev"
            :disabled="marking || chunk.orderIndex === 0"
            class="text-sm border border-gray-300 text-gray-700 px-3 py-2 rounded-lg hover:border-gray-500 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
          >
            ← Previous
          </button>
          <button
            @click="toggleRaw"
            class="text-sm text-gray-500 hover:text-gray-900 transition-colors underline underline-offset-2"
          >
            {{ showRaw ? 'Hide text' : 'Show original' }}
          </button>
        </div>

        <button
          @click="handleMarkRead"
          :disabled="marking"
          class="bg-gray-900 text-white text-sm font-medium px-6 py-2.5 rounded-lg hover:bg-gray-800 transition-colors disabled:opacity-50"
        >
          {{ marking ? 'Saving...' : 'Mark as Read →' }}
        </button>
      </div>

      <!-- Raw text toggle -->
      <div v-if="showRaw" class="mt-6 bg-gray-100 rounded-2xl p-5">
        <p class="text-xs font-medium text-gray-400 uppercase tracking-wide mb-3">Original Text</p>
        <p class="text-sm text-gray-700 leading-relaxed whitespace-pre-wrap">{{ chunk.chunkText }}</p>
      </div>
    </div>

    <!-- Error -->
    <div v-else class="text-center py-20 text-red-500 text-sm">Failed to load chunk. Please try again.</div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue';
import { useRoute } from 'vue-router';
import ChunkCard from '../components/ChunkCard.vue';
import ProgressBar from '../components/ProgressBar.vue';
import { getCurrentChunk, markAsRead, prevChunk, retrySummary } from '../services/api.js';

const route = useRoute();
const documentId = route.params.id;

const chunk = ref(null);
const loading = ref(true);
const marking = ref(false);
const retrying = ref(false);
const showRaw = ref(false);

async function fetchCurrent() {
  loading.value = true;
  try {
    const { data } = await getCurrentChunk(documentId);
    chunk.value = data;
    showRaw.value = false;
  } finally {
    loading.value = false;
  }
}

async function handleMarkRead() {
  marking.value = true;
  try {
    await markAsRead(documentId);
    await fetchCurrent();
  } finally {
    marking.value = false;
  }
}

async function handlePrev() {
  marking.value = true;
  try {
    await prevChunk(documentId);
    await fetchCurrent();
  } finally {
    marking.value = false;
  }
}

async function handleRetry() {
  retrying.value = true;
  try {
    await retrySummary(documentId);
    // Poll once after a short wait to show updated state
    setTimeout(fetchCurrent, 3000);
  } finally {
    retrying.value = false;
  }
}

function toggleRaw() {
  showRaw.value = !showRaw.value;
}

onMounted(fetchCurrent);
</script>
