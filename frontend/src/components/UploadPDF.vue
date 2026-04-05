<template>
  <!-- Modal backdrop -->
  <div class="fixed inset-0 bg-black/40 flex items-center justify-center z-50 px-4" @click.self="$emit('close')">
    <div class="bg-white rounded-2xl shadow-xl w-full max-w-md p-6">
      <div class="flex items-center justify-between mb-5">
        <h2 class="text-lg font-semibold text-gray-900">Upload PDF</h2>
        <button @click="$emit('close')" class="text-gray-400 hover:text-gray-900 transition-colors text-xl leading-none">&times;</button>
      </div>

      <form @submit.prevent="handleUpload" class="space-y-4">
        <!-- Title -->
        <div>
          <label class="block text-sm font-medium text-gray-700 mb-1">Title (optional)</label>
          <input
            v-model="title"
            type="text"
            placeholder="Auto-detected from filename"
            class="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-gray-900"
          />
        </div>

        <!-- File drop zone -->
        <div
          class="border-2 border-dashed rounded-xl p-6 text-center transition-colors"
          :class="file ? 'border-gray-900 bg-gray-50' : 'border-gray-300 hover:border-gray-400'"
          @dragover.prevent
          @drop.prevent="onDrop"
        >
          <input
            ref="fileInput"
            type="file"
            accept=".pdf"
            class="hidden"
            @change="onFileChange"
          />

          <div v-if="!file">
            <p class="text-2xl mb-2">📄</p>
            <p class="text-sm text-gray-600 font-medium">Drag & drop a PDF here</p>
            <p class="text-xs text-gray-400 mt-1">or</p>
            <button
              type="button"
              @click="fileInput.click()"
              class="mt-2 text-sm text-gray-900 font-medium underline underline-offset-2 hover:text-gray-600"
            >
              Browse files
            </button>
          </div>

          <div v-else class="flex items-center gap-3">
            <span class="text-2xl">✅</span>
            <div class="text-left flex-1 min-w-0">
              <p class="text-sm font-medium text-gray-900 truncate">{{ file.name }}</p>
              <p class="text-xs text-gray-400">{{ formatSize(file.size) }}</p>
            </div>
            <button type="button" @click="file = null" class="text-gray-400 hover:text-red-500 text-lg">&times;</button>
          </div>
        </div>

        <p v-if="error" class="text-red-600 text-sm">{{ error }}</p>

        <p v-if="success" class="text-green-600 text-sm font-medium">
          Uploaded! Summarization running in background.
        </p>

        <button
          type="submit"
          :disabled="!file || uploading"
          class="w-full bg-gray-900 text-white rounded-lg py-2.5 text-sm font-medium hover:bg-gray-800 transition-colors disabled:opacity-50"
        >
          {{ uploading ? 'Uploading...' : 'Upload & Process' }}
        </button>
      </form>
    </div>
  </div>
</template>

<script setup>
import { ref } from 'vue';
import { uploadDocument } from '../services/api.js';

const emit = defineEmits(['close', 'uploaded']);

const file = ref(null);
const title = ref('');
const uploading = ref(false);
const error = ref('');
const success = ref(false);
const fileInput = ref(null);

function onFileChange(e) {
  const selected = e.target.files[0];
  if (selected) file.value = selected;
}

function onDrop(e) {
  const dropped = e.dataTransfer.files[0];
  if (dropped?.type === 'application/pdf') {
    file.value = dropped;
  } else {
    error.value = 'Please drop a PDF file.';
  }
}

function formatSize(bytes) {
  return bytes < 1024 * 1024
    ? `${(bytes / 1024).toFixed(0)} KB`
    : `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

async function handleUpload() {
  if (!file.value) return;
  uploading.value = true;
  error.value = '';
  success.value = false;

  const formData = new FormData();
  formData.append('pdf', file.value);
  if (title.value) formData.append('title', title.value);

  try {
    await uploadDocument(formData);
    success.value = true;
    setTimeout(() => emit('uploaded'), 1200);
  } catch (err) {
    error.value = err.response?.data?.error || 'Upload failed. Please try again.';
  } finally {
    uploading.value = false;
  }
}
</script>
