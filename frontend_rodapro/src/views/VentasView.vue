<script setup lang="ts">
import VentaList from '@/components/venta/VentaList.vue'
import VentaDetalle from '@/components/venta/VentaDetalle.vue'
import { Button } from 'primevue'
import { ref } from 'vue'
import { useRouter } from 'vue-router'

const router = useRouter()
const mostrarDialog = ref<boolean>(false)
const ventasListRef = ref<typeof VentaList | null>(null)
const idVenta = ref<number>(0)

function handleVer(venta: { id: number }) {
  idVenta.value = venta.id
  mostrarDialog.value = true
}

function handleAnulado() {
  ventasListRef.value?.obtenerLista()
}

function handleCloseDialog() {
  mostrarDialog.value = false
}
</script>

<template>
  <div class="rp-card p-3">
    <div class="d-flex align-items-center justify-content-between mb-3">
      <h2 class="h4 m-0">Ventas</h2>
      <Button label="Nueva venta" icon="pi pi-plus" @click="router.push('/punto-venta')" />
    </div>
    <VentaList ref="ventasListRef" @ver="handleVer" />
    <VentaDetalle
      :mostrar="mostrarDialog"
      :idVenta="idVenta"
      @anulado="handleAnulado"
      @close="handleCloseDialog"
    />
  </div>
</template>

<style scoped></style>
