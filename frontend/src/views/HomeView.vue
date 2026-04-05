<template>
  <div class="max-w-2xl mx-auto px-4 py-10">
    <!-- Header -->
    <div class="flex items-center justify-between mb-8">
      <div>
        <h1 class="text-xl font-bold text-gray-900">Your Library</h1>
        <p class="text-sm text-gray-500 mt-0.5">Pick up where you left off</p>
      </div>
      <button
        @click="showUpload = true"
        class="bg-gray-900 text-white text-sm font-medium px-4 py-2 rounded-lg hover:bg-gray-800 transition-colors"
      >
        + Upload PDF
      </button>
    </div>

    <!-- Upload Modal -->
    <UploadPDF v-if="showUpload" @close="showUpload = false" @uploaded="onUploaded" />

    <!-- Loading -->
    <div v-if="loading" class="text-center py-20 text-gray-400 text-sm">Loading your library...</div>

    <!-- Empty state -->
    <div v-else-if="documents.length === 0" class="text-center py-20">
      <p class="text-4xl mb-4">📚</p>
      <p class="text-gray-600 font-medium">No PDFs yet</p>
      <p class="text-gray-400 text-sm mt-1">Upload a PDF to start your daily reading habit</p>
      <button
        @click="showUpload = true"
        class="mt-4 bg-gray-900 text-white text-sm font-medium px-5 py-2.5 rounded-lg hover:bg-gray-800 transition-colors"
      >
        Upload your first PDF
      </button>
    </div>

    <!-- Document list -->
    <div v-else class="space-y-3">
      <div
        v-for="doc in documents"
        :key="doc.id"
        @click="$router.push(`/reader/${doc.id}`)"
        class="bg-white border border-gray-200 rounded-2xl p-5 cursor-pointer hover:border-gray-400 transition-all"
      >
        <div class="flex items-start justify-between gap-4">
          <div class="flex-1 min-w-0">
            <p class="font-semibold text-gray-900 truncate">{{ doc.title }}</p>
            <p class="text-xs text-gray-400 mt-0.5">{{ formatDate(doc.createdAt) }}</p>
          </div>
          <span
            v-if="doc.isComplete"
            class="shrink-0 text-xs bg-green-100 text-green-700 font-medium px-2 py-0.5 rounded-full"
          >
            Complete
          </span>
          <span
            v-else
            class="shrink-0 text-xs bg-blue-100 text-blue-700 font-medium px-2 py-0.5 rounded-full"
          >
            {{ doc.currentIndex }}/{{ doc.totalChunks }}
          </span>
        </div>

        <!-- Progress bar -->
        <ProgressBar :current="doc.currentIndex" :total="doc.totalChunks" class="mt-4" />
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue';
import UploadPDF from '../components/UploadPDF.vue';
import ProgressBar from '../components/ProgressBar.vue';
import { getDocuments } from '../services/api.js';

const documents = ref([]);
const loading = ref(true);
const showUpload = ref(false);

async function fetchDocuments() {
  loading.value = true;
  try {
    const { data } = await getDocuments();
    documents.value = data;
  } finally {
    loading.value = false;
  }
}

function onUploaded() {
  showUpload.value = false;
  fetchDocuments();
}

function formatDate(dateStr) {
  return new Date(dateStr).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

onMounted(fetchDocuments);
</script>
