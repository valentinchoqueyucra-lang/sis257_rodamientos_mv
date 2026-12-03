<script setup lang="ts">
import type { FiltroEstado } from '@/helpers'

const modelo = defineModel<FiltroEstado>({ default: 'todos' })
</script>

<template>
  <select v-model="modelo" class="form-select estado-filtro" aria-label="Filtrar por estado">
    <option value="todos">Todos los estados</option>
    <option value="activos">Solo activos</option>
    <option value="inactivos">Solo inactivos</option>
  </select>
</template>

<style scoped>
.estado-filtro {
  width: auto;
  min-width: 170px;
}
</style>
