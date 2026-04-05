<template>
  <div>
    <div class="w-full bg-gray-100 rounded-full h-1.5">
      <div
        class="bg-gray-900 h-1.5 rounded-full transition-all duration-500"
        :style="{ width: `${percent}%` }"
      ></div>
    </div>
    <p class="text-xs text-gray-400 mt-1">{{ percent }}% complete</p>
  </div>
</template>

<script setup>
import { computed } from 'vue';

const props = defineProps({
  current: { type: Number, required: true },
  total: { type: Number, required: true },
});

const percent = computed(() =>
  props.total === 0 ? 0 : Math.round((props.current / props.total) * 100)
);
</script>
