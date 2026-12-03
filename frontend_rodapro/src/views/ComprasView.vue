<script setup lang="ts">
import CompraList from '@/components/compra/CompraList.vue'
import CompraDetalle from '@/components/compra/CompraDetalle.vue'
import { Button } from 'primevue'
import { ref } from 'vue'
import { useRouter } from 'vue-router'

const router = useRouter()
const mostrarDialog = ref<boolean>(false)
const comprasListRef = ref<typeof CompraList | null>(null)
const idCompra = ref<number>(0)

function handleVer(compra: { id: number }) {
  idCompra.value = compra.id
  mostrarDialog.value = true
}

function handleAnulado() {
  comprasListRef.value?.obtenerLista()
}

function handleCloseDialog() {
  mostrarDialog.value = false
}
</script>

<template>
  <div class="rp-card p-3">
    <div class="d-flex align-items-center justify-content-between mb-3">
      <h2 class="h4 m-0">Compras</h2>
      <Button label="Nueva compra" icon="pi pi-plus" @click="router.push('/compras/nueva')" />
    </div>
    <CompraList ref="comprasListRef" @ver="handleVer" />
    <CompraDetalle
      :mostrar="mostrarDialog"
      :idCompra="idCompra"
      @anulado="handleAnulado"
      @close="handleCloseDialog"
    />
  </div>
</template>

<style scoped></style>
