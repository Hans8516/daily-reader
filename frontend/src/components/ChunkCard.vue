<template>
  <div class="bg-white border border-gray-200 rounded-2xl p-6">
    <!-- Summary ready -->
    <div v-if="chunk.isSummarized && chunk.summary">
      <p class="text-xs font-medium text-gray-400 uppercase tracking-wide mb-4">Summary</p>
      <ul class="space-y-3">
        <li
          v-for="(point, i) in bulletPoints"
          :key="i"
          class="flex items-start gap-3"
        >
          <span class="mt-0.5 w-1.5 h-1.5 rounded-full bg-gray-900 shrink-0"></span>
          <span class="text-gray-800 text-sm leading-relaxed">{{ point }}</span>
        </li>
      </ul>
    </div>

    <!-- Summarization failed -->
    <div v-else-if="chunk.summaryFailed" class="text-center py-8">
      <p class="text-2xl mb-2">⚠️</p>
      <p class="text-sm text-gray-700 font-medium">Summarization failed</p>
      <p class="text-xs text-gray-400 mt-1 mb-4">Ollama could not process this chunk.</p>
      <button
        @click="$emit('retry')"
        :disabled="retrying"
        class="text-sm bg-gray-900 text-white px-4 py-2 rounded-lg hover:bg-gray-800 transition-colors disabled:opacity-50"
      >
        {{ retrying ? 'Retrying...' : 'Retry Summarization' }}
      </button>
    </div>

    <!-- Summarization in progress -->
    <div v-else class="text-center py-8">
      <div class="inline-block w-6 h-6 border-2 border-gray-300 border-t-gray-900 rounded-full animate-spin mb-3"></div>
      <p class="text-sm text-gray-500 font-medium">Summarizing with Gemma 4...</p>
      <p class="text-xs text-gray-400 mt-1">Refresh in a moment to check.</p>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue';

const props = defineProps({
  chunk: { type: Object, required: true },
  retrying: { type: Boolean, default: false },
});

defineEmits(['retry']);

const bulletPoints = computed(() => {
  if (!props.chunk.summary) return [];
  return props.chunk.summary
    .split('\n')
    .map(line => line.replace(/^[•\-\*]\s*/, '').trim())
    .filter(line => line.length > 0);
});
</script>
