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

    <!-- Summarization in progress -->
    <div v-else class="text-center py-8">
      <div class="inline-block w-6 h-6 border-2 border-gray-300 border-t-gray-900 rounded-full animate-spin mb-3"></div>
      <p class="text-sm text-gray-500 font-medium">Summarizing with Gemma 4...</p>
      <p class="text-xs text-gray-400 mt-1">This may take a moment. Refresh to check.</p>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue';

const props = defineProps({
  chunk: { type: Object, required: true },
});

const bulletPoints = computed(() => {
  if (!props.chunk.summary) return [];
  return props.chunk.summary
    .split('\n')
    .map(line => line.replace(/^[•\-\*]\s*/, '').trim())
    .filter(line => line.length > 0);
});
</script>
