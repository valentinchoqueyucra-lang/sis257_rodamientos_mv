<script setup lang="ts">
defineProps<{ estado?: boolean }>()
</script>

<template>
  <span class="badge" :class="estado === false ? 'text-bg-secondary' : 'text-bg-success'">
    {{ estado === false ? 'Inactivo' : 'Activo' }}
  </span>
</template>
