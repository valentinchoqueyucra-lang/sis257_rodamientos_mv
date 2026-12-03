<script setup lang="ts">
import MovimientoInventarioList from '@/components/movimiento-inventario/MovimientoInventarioList.vue'
import MovimientoInventarioSave from '@/components/movimiento-inventario/MovimientoInventarioSave.vue'
import { Button } from 'primevue'
import { ref } from 'vue'

const mostrarDialog = ref<boolean>(false)
const movimientosListRef = ref<typeof MovimientoInventarioList | null>(null)

function handleCreate() {
  mostrarDialog.value = true
}

function handleSave() {
  movimientosListRef.value?.obtenerLista()
}

function handleCloseDialog() {
  mostrarDialog.value = false
}
</script>

<template>
  <div class="rp-card p-3">
    <div class="d-flex align-items-center justify-content-between mb-3">
      <h2 class="h4 m-0">Inventario / Kardex</h2>
      <Button label="Ajuste de inventario" icon="pi pi-plus" @click="handleCreate" />
    </div>
    <MovimientoInventarioList ref="movimientosListRef" />
    <MovimientoInventarioSave
      :mostrar="mostrarDialog"
      @guardar="handleSave"
      @close="handleCloseDialog"
    />
  </div>
</template>

<style scoped></style>
